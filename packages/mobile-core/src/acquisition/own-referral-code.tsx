import {
  formatListDate,
  getGetOwnReferralCodeQueryKey,
  useChangeOwnReferralCode,
  useGetOwnReferralCode,
} from "@pilates/api-contracts";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Pressable, StyleSheet } from "react-native";

import { useMountedAt } from "../time/mounted-at";
import { Glyph } from "../ui/glyph";
import { Text, type TextLayoutStyle } from "../ui/text";
import { TextButton } from "../ui/text-button";
import { colors, spacing } from "../ui/tokens";
import { type CodeStatus, ReferralCodeSheet } from "./referral-code-sheet";

// The API's refusals of a save (BKM-017), shown on the sheet's status line.
const refusals: Record<string, CodeStatus> = {
  referral_code_blocked: "blocked",
  referral_code_change_too_soon: "too_soon",
  referral_code_in_use: "in_use",
  referral_code_malformed: "malformed",
};

type EditReferralCodeProps = {
  fetcher: typeof fetch;
  /** Who registers with the code: «amigas» for a client, «clientas» for staff (E45). */
  invitees?: "amigas" | "clientas";
  /** «icon»: a pencil and «Editar», with the wait line left to `ReferralCodeWaitLine`. */
  look?: "icon" | "link";
  /** On the 600 hero card (E-F13): the link and the wait line in white. */
  onDark?: boolean;
  /** The new code is saved: the screen shows «Código actualizado» and reloads. */
  onChanged: (code: string) => void;
};

type Step = "closed" | "confirming" | "editing";

/** Her code and, inside the 30 days, the day she can change it again. */
function useOwnCode(fetcher: typeof fetch) {
  const own = useGetOwnReferralCode({ fetcher });
  const mountedAt = useMountedAt();
  if (own.data?.status !== 200) return null;
  const { editableFrom, referralCode } = own.data.data;
  if (referralCode === null) return null;
  const waiting = editableFrom !== null && new Date(editableFrom).getTime() > mountedAt;
  return { code: referralCode, waitsUntil: waiting ? editableFrom : null };
}

/** «Podrás cambiarlo de nuevo el …» on its own, under a card whose row has no room for it. */
export function ReferralCodeWaitLine({
  fetcher,
  style,
}: {
  fetcher: typeof fetch;
  style?: TextLayoutStyle;
}) {
  const until = useOwnCode(fetcher)?.waitsUntil ?? null;
  return until === null ? null : (
    <Text style={style} variant="secundario">
      Podrás cambiarlo de nuevo el {formatListDate(until)}
    </Text>
  );
}

/**
 * C16 / S30's «Editar código», its sheet and its confirmation (follow-ups 228
 * and 229). Inside the 30 days it shows when she can change the code again.
 */
export function EditReferralCode({
  fetcher,
  invitees = "amigas",
  look = "link",
  onChanged,
  onDark = false,
}: EditReferralCodeProps) {
  const queryClient = useQueryClient();
  const own = useOwnCode(fetcher);
  const change = useChangeOwnReferralCode({ fetcher });
  const [step, setStep] = useState<Step>("closed");
  const [code, setCode] = useState("");
  const [refusal, setRefusal] = useState<CodeStatus | null>(null);

  if (own === null) return null;
  const { code: current, waitsUntil } = own;
  if (waitsUntil !== null) {
    return look === "icon" ? null : (
      <Text style={styles.waitLine} tone={onDark ? "onRose" : "ink"} variant="secundario">
        Podrás cambiarlo de nuevo el {formatListDate(waitsUntil)}
      </Text>
    );
  }

  const open = () => {
    setCode(current);
    setRefusal(null);
    setStep("editing");
  };
  const save = () => {
    change.mutate(
      { data: { referralCode: code } },
      {
        onSettled: (response) => {
          if (response?.status === 200) {
            queryClient.setQueryData(getGetOwnReferralCodeQueryKey(), response);
            setStep("closed");
            onChanged(response.data.referralCode ?? code);
            return;
          }
          const problem = (response?.data ?? {}) as { code?: string };
          // A network failure or an unexpected answer can be tried again.
          setRefusal(refusals[problem.code ?? ""] ?? "failed");
          setStep("editing");
        },
      },
    );
  };

  return (
    // E-F13: each app sets «Editar código» on its own white card.
    <>
      {look === "icon" ? (
        <Pressable
          accessibilityLabel="Editar código"
          accessibilityRole="button"
          hitSlop={spacing.xs}
          onPress={open}
          style={({ pressed }) => [styles.icon, pressed && styles.pressed]}
        >
          <Glyph color={colors.onEmphasis} name="pencil" size={18} strokeWidth={1.7} />
          <Text tone="onRose" variant="enlace">
            Editar
          </Text>
        </Pressable>
      ) : (
        <TextButton
          label="Editar código"
          onPress={open}
          style={styles.edit}
          tone={onDark ? "onRose" : "ink"}
          trailingChevron
        />
      )}
      <ReferralCodeSheet
        code={code}
        invitees={invitees}
        confirmation={
          step === "confirming"
            ? {
                busy: change.isPending,
                current,
                onBack: () => setStep("editing"),
                onConfirm: save,
              }
            : null
        }
        fetcher={fetcher}
        onChangeCode={(next) => {
          setRefusal(null);
          setCode(next);
        }}
        onDismiss={() => setStep("closed")}
        onSave={() => setStep("confirming")}
        refusal={refusal}
        visible={step !== "closed"}
      />
    </>
  );
}

const styles = StyleSheet.create({
  edit: { minHeight: 44, paddingHorizontal: 0 },
  icon: { alignItems: "center", flexDirection: "row", gap: 6, minHeight: 44 },
  pressed: { opacity: 0.7 },
  waitLine: { paddingVertical: spacing.sm, width: "100%" },
});
