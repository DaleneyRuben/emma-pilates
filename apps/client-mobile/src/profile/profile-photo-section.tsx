import {
  getGetCurrentClientProfileQueryKey,
  removeCurrentClientPhoto,
  setCurrentClientPhoto,
  type ClientProfileDto,
} from "@pilates/api-contracts";
import {
  InlineError,
  NoticeRow,
  PhotoUploadRing,
  profilePhotoMaxEdge,
  spacing,
  surfaces,
  TextButton,
} from "@pilates/mobile-core";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { useClientFetcher } from "../client-fetcher";
import { pickImage, uploadImage, type PickedImage } from "../uploads/image-upload";
import { ClientAvatar } from "./client-avatar";
import { useClientPhoto } from "./use-client-photo";

type PhotoState =
  | { status: "idle" }
  | { status: "preparing"; previewUri: string }
  | { status: "uploading"; picked: PickedImage }
  | { status: "saved"; picked: PickedImage }
  | { status: "upload-failed"; picked: PickedImage }
  | { status: "removing" }
  | { status: "removal-failed" };

const uploadFailed = "No pudimos subir tu foto. Tus otros cambios sí se guardaron.";
const removalFailed = "No pudimos quitar la foto. Inténtalo de nuevo.";
const avatarSize = 96;

// Client 22's «Cambiar foto» / «Quitar foto». Walkthrough n.º 14 (C22c,
// C22d): the chosen photo shows in the circle at once, under a ring while it
// uploads in the background; nothing else waits for it, «Guardar cambios»
// included. Only a failure speaks, and «Reintentar» sends the same photo.
export function ProfilePhotoSection({ client }: { client: ClientProfileDto }) {
  const fetcher = useClientFetcher();
  const queryClient = useQueryClient();
  const [state, setState] = useState<PhotoState>({ status: "idle" });
  const storedUri = useClientPhoto(client.photo?.imageAssetId ?? null);
  const busy =
    state.status === "preparing" || state.status === "uploading" || state.status === "removing";
  const uploading = state.status === "preparing" || state.status === "uploading";
  // The chosen photo shows at once, the picker's own uri while it is being
  // prepared (Android's `content://`), and stays until the stored one loads.
  const shownUri =
    state.status === "preparing"
      ? state.previewUri
      : state.status === "uploading" || state.status === "upload-failed"
        ? state.picked.uri
        : state.status === "saved"
          ? (storedUri ?? state.picked.uri)
          : state.status === "removing"
            ? null
            : storedUri;
  // C22c, C22d: a first photo has «Quitar foto» too, while and after it uploads.
  const removable = state.status !== "removing" && (client.photo !== null || shownUri !== null);

  const remember = (profile: ClientProfileDto) =>
    queryClient.setQueryData(getGetCurrentClientProfileQueryKey(), {
      data: profile,
      status: 200,
      headers: new Headers(),
    });

  const upload = async (picked: PickedImage) => {
    setState({ status: "uploading", picked });
    try {
      const imageAssetId = await uploadImage(picked, "profile_photo", fetcher);
      const response = await setCurrentClientPhoto(
        { imageAssetId },
        { headers: { "Content-Type": "application/json" } },
        fetcher,
      );
      if (response.status !== 200) throw new Error("photo_attachment_failed");
      remember(response.data);
      setState({ status: "saved", picked });
    } catch {
      setState({ status: "upload-failed", picked });
    }
  };

  const change = async () => {
    const previous = state;
    const picked = await pickImage({
      maxEdge: profilePhotoMaxEdge,
      onPicked: (previewUri) => setState({ status: "preparing", previewUri }),
    }).catch(() => null);
    if (picked === null) {
      setState(previous);
      return;
    }
    await upload(picked);
  };

  const remove = async () => {
    // A first photo that never reached the server just leaves the circle.
    if (client.photo === null) {
      setState({ status: "idle" });
      return;
    }
    setState({ status: "removing" });
    // 1-58: a request that never arrives fails like a refused one (C22f).
    const response = await removeCurrentClientPhoto(undefined, fetcher).catch(() => null);
    if (response?.status !== 204) {
      setState({ status: "removal-failed" });
      return;
    }
    remember({ ...client, photo: null });
    setState({ status: "idle" });
  };

  return (
    <View style={styles.section} testID="profile-photo-section">
      <PhotoUploadRing size={avatarSize} uploading={uploading}>
        <ClientAvatar name={client.name} photoUri={shownUri} size={avatarSize} />
      </PhotoUploadRing>
      <View style={styles.actions}>
        <TextButton
          disabled={busy}
          keepsInk
          label="Cambiar foto"
          onPress={() => void change()}
          style={styles.link}
        />
        {!removable ? null : (
          <TextButton
            disabled={busy}
            keepsInk
            label="Quitar foto"
            onPress={() => void remove()}
            style={styles.link}
          />
        )}
      </View>
      {state.status === "upload-failed" ? (
        <>
          {/* C22d: the soft full-width strip, a Destructivo alert and Plomo words. */}
          <View style={styles.stretch}>
            <NoticeRow
              bordered
              compact
              danger
              inkWords
              message={uploadFailed}
              soft
              style={styles.stretch}
              testID="photo-upload-failed"
            />
          </View>
          <TextButton
            label="Reintentar"
            onPress={() => void upload(state.picked)}
            style={styles.link}
          />
        </>
      ) : null}
      {state.status === "removal-failed" ? (
        // C22f: left-aligned across the card, never centred under the links.
        <View style={styles.stretch} testID="photo-removal-failed">
          <InlineError>{removalFailed}</InlineError>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: "row", gap: spacing.xlSm },
  link: { paddingHorizontal: 0 },
  stretch: { alignSelf: "stretch" },
  // C22: the photo and its links between their own lines.
  section: {
    ...surfaces.card,
    alignItems: "center",
    gap: spacing.smd,
    paddingBottom: spacing.md,
    paddingTop: spacing.lg,
  },
});
