import { zodResolver } from "@hookform/resolvers/zod";
import {
  getGetCurrentAccountEmailChangeQueryKey,
  getGetCurrentClientProfileQueryKey,
  requestCurrentAccountEmailChange,
  updateCurrentClientProfile,
  useGetCurrentClientProfile,
  type ClientProfileDto,
} from "@pilates/api-contracts";
import {
  FormErrorSummary,
  FormField,
  FormScrollView,
  NoticeRow,
  parseStoredPhone,
  PhoneField,
  phoneProblem,
  PrimaryButton,
  QueryFailure,
  Screen,
  ScreenTopBar,
  spacing,
  storedPhone,
  surfaces,
  TabletColumn,
  type PhoneValue,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Keyboard, StyleSheet, View } from "react-native";
import { z } from "zod";

import { useClientFetcher } from "../client-fetcher";
import { EmailChangeSection, normalizeEmail } from "./email-change-section";
import { EditProfileLoading } from "./profile-loading";
import { ProfilePhotoSection } from "./profile-photo-section";

// FIX-037: the mobile is required, with its country (follow-up 236). A stored
// phone left untouched (none, or one from before the rule) goes back as it
// was; any change must be a valid mobile.
const isUntouched = (phone: PhoneValue, stored: string | null): boolean => {
  const start = parseStoredPhone(stored);
  // By code: the form keeps a copy of the country, not the same object.
  return phone.country.iso === start.country.iso && phone.digits === start.digits;
};

const profileSchema = (stored: string | null) =>
  z.object({
    name: z.string().trim().min(1, "Escribe tu nombre."),
    email: z.string().trim().email("Escribe un correo válido."),
    phone: z.custom<PhoneValue>().superRefine((phone, context) => {
      if (isUntouched(phone, stored)) return;
      const problem = phoneProblem(phone.country, phone.digits);
      if (problem !== null) context.addIssue({ code: "custom", message: problem });
    }),
  });

type ProfileValues = z.infer<ReturnType<typeof profileSchema>>;

// FormB (FIX-089): the labels the summary names, in the form's order.
// Round 2 (C22b, OQ-3): the box shows only with three or more wrong fields.
const summaryFromFields = 3;
const fieldLabels: Record<keyof ProfileValues, string> = {
  name: "Nombre",
  email: "Correo electrónico",
  phone: "Celular",
};

function EditProfileForm({
  client,
  defaults,
  onSaved,
}: {
  client: ClientProfileDto;
  defaults: ProfileValues;
  onSaved: () => void;
}) {
  const fetcher = useClientFetcher();
  const queryClient = useQueryClient();
  const [failed, setFailed] = useState(false);
  const {
    control,
    formState: { errors, isSubmitting },
    handleSubmit,
    reset,
  } = useForm<ProfileValues>({
    defaultValues: defaults,
    resolver: zodResolver(profileSchema(client.phone ?? null)),
  });

  const wrong = (Object.keys(fieldLabels) as (keyof ProfileValues)[])
    .filter((field) => errors[field] !== undefined)
    .map((field) => fieldLabels[field]);

  const send = async (values: ProfileValues) => {
    const response = await updateCurrentClientProfile(
      {
        name: values.name.trim(),
        phone: isUntouched(values.phone, client.phone ?? null)
          ? (client.phone ?? null)
          : storedPhone(values.phone.country, values.phone.digits),
      },
      { headers: { "Content-Type": "application/json" } },
      fetcher,
    );

    if (response.status !== 200) {
      setFailed(true);
      return;
    }
    queryClient.setQueryData(getGetCurrentClientProfileQueryKey(), response);

    // A new address is only asked for (IDN-008): the profile keeps the
    // current one until the link sent to the new mailbox is opened.
    if (normalizeEmail(values.email) === normalizeEmail(client.email)) {
      onSaved();
      return;
    }
    const requested = await requestCurrentAccountEmailChange(
      { email: values.email.trim() },
      { headers: { "Content-Type": "application/json" } },
      fetcher,
    );
    if (requested.status !== 202) {
      setFailed(true);
      return;
    }
    await queryClient.invalidateQueries({
      queryKey: getGetCurrentAccountEmailChangeQueryKey(),
    });
    reset({ ...values, email: client.email });
  };
  // 1-58: a request that never arrives fails like a refused one (C22g).
  const save = handleSubmit((values) => {
    Keyboard.dismiss();
    setFailed(false);
    return send(values).catch(() => setFailed(true));
  });

  return (
    <FormScrollView contentContainerStyle={styles.form} keyboardVerticalOffset={spacing.xxl}>
      {/* 22T: a centred 560 pt column on a tablet. */}
      <View testID="edit-profile-form">
        <TabletColumn gap={spacing.md} width={560}>
          {wrong.length >= summaryFromFields ? <FormErrorSummary fields={wrong} /> : null}
          <ProfilePhotoSection client={client} />
          <View style={styles.card} testID="edit-profile-fields">
            <Controller
              control={control}
              name="name"
              render={({ field }) => (
                <FormField
                  autoCapitalize="words"
                  error={errors.name?.message}
                  label="Nombre"
                  onBlur={field.onBlur}
                  onChangeText={field.onChange}
                  value={field.value}
                />
              )}
            />
            <Controller
              control={control}
              name="email"
              render={({ field }) => (
                <FormField
                  autoCapitalize="none"
                  autoCorrect={false}
                  error={errors.email?.message}
                  keyboardType="email-address"
                  label="Correo electrónico"
                  onBlur={field.onBlur}
                  onChangeText={field.onChange}
                  value={field.value}
                />
              )}
            />
            <EmailChangeSection />
            <Controller
              control={control}
              name="phone"
              render={({ field }) => (
                <PhoneField
                  error={errors.phone?.message}
                  onChange={field.onChange}
                  value={field.value}
                />
              )}
            />
          </View>
          {failed ? (
            <NoticeRow danger message="No pudimos guardar los cambios. Inténtalo de nuevo." />
          ) : null}
          {/* Walkthrough n.º 6: the button ends the form and scrolls with it. */}
          <PrimaryButton busy={isSubmitting} label="Guardar cambios" onPress={() => void save()} />
        </TabletColumn>
      </View>
    </FormScrollView>
  );
}

export function EditProfileScreen() {
  const navigation = useNavigation<{ goBack: () => void }>();
  const fetcher = useClientFetcher();
  const profile = useGetCurrentClientProfile({ fetcher });

  const header = (
    <>
      <ScreenTopBar
        tabletWidth={560}
        backLabel="Perfil"
        fullBleed
        onBack={() => navigation.goBack()}
        title="Editar perfil"
      />
    </>
  );

  if (profile.isPending) {
    return (
      <Screen style={styles.screen}>
        {header}
        <EditProfileLoading />
      </Screen>
    );
  }

  if (profile.isError || profile.data.status !== 200) {
    return (
      <Screen style={styles.screen}>
        {header}
        <QueryFailure label="No pudimos cargar tu perfil." onRetry={() => void profile.refetch()} />
      </Screen>
    );
  }

  const client = profile.data.data;

  return (
    <Screen style={styles.screen}>
      {header}
      <EditProfileForm
        client={client}
        defaults={{ name: client.name, email: client.email, phone: parseStoredPhone(client.phone) }}
        onSaved={() => navigation.goBack()}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  // C22: the fields on the ground, as wide as the button (344u).
  card: { ...surfaces.controls, gap: spacing.mdLg },
  form: { gap: spacing.md, paddingBottom: spacing.lg },
  screen: { gap: spacing.md },
});
