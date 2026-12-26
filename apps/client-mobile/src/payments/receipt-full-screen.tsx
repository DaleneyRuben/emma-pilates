import { FullScreenImage, OutlinedButton } from "@pilates/mobile-core";
import { useState } from "react";
import { Platform, useWindowDimensions } from "react-native";

import { balancedText } from "../home/balanced-text";

const receiptNote = "Revisa que se lean el monto, la fecha y el destinatario.";

/** C10v (walkthrough n.º 23): the receipt big, to check before sending. */
export function ReceiptFullScreen({
  onChange,
  onClose,
  uri,
  visible,
}: {
  onChange: () => void;
  onClose: () => void;
  uri: string | null;
  visible: boolean;
}) {
  const { fontScale } = useWindowDimensions();
  const [ratio, setRatio] = useState(1);
  return (
    <FullScreenImage
      aspectRatio={ratio}
      centred
      footer={
        <OutlinedButton
          label="Cambiar comprobante"
          onPress={() => {
            // iOS presents one modal at a time: the picker waits for the
            // big view to close (review; as the Staff invoice's «Cambiar»).
            onClose();
            setTimeout(onChange, Platform.OS === "ios" ? 400 : 0);
          }}
        />
      }
      framed
      label="Comprobante adjunto"
      note={fontScale > 1.2 ? receiptNote : balancedText(receiptNote, 30)}
      onClose={onClose}
      // C10v: a phone screenshot stands tall, not small inside a square.
      onRatio={setRatio}
      title="Tu comprobante"
      tone="light"
      uri={uri}
      visible={visible}
    />
  );
}
