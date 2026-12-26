import { StyleSheet, View } from "react-native";
import Svg, { Path, Rect, Text as SvgText } from "react-native-svg";

import { PinkCircle } from "../ui/drawn-top";
import { Glyph } from "../ui/glyph";
import { brand, colors, rosa } from "../ui/tokens";
import { typeFaces } from "../ui/type-scale";

/** The drawing's own size, in the sheet the others are scaled from (390 × 844). */
const sheet = { height: 300, width: 342 };
const middle = sheet.width / 2;

/**
 * The email itself (follow-up 361, 14B): an open envelope with who sends it,
 * its subject and its button, in the words of the backend's
 * `spanish-authentication-email-renderer.ts`; if those change, change them
 * here. It bounced, so the envelope is closed. It is one image to a screen
 * reader, never a button.
 */
export function SentEmail({ bounced = false, width }: { bounced?: boolean; width: number }) {
  const scale = width / sheet.width;
  const line = { stroke: brand.rosaProfundo, strokeLinejoin: "round", strokeWidth: 1.8 } as const;
  return (
    <View
      accessibilityLabel={
        bounced
          ? "Sobre cerrado"
          : "Correo de Emma Pilates Studio: «Confirma tu correo para activar tu cuenta», con el botón «Confirmar mi correo»"
      }
      accessibilityRole="image"
      accessible
      style={{ height: sheet.height * scale, width }}
      testID={bounced ? "sent-email-closed" : "sent-email"}
    >
      <PinkCircle left={36 * scale} size={270 * scale} testID="sent-email-circle" top={6 * scale} />
      <Svg
        height={sheet.height * scale}
        style={styles.drawing}
        viewBox={`0 0 ${sheet.width} ${sheet.height}`}
        width={width}
      >
        {bounced ? (
          <>
            <Path
              d="M67 118h208a16 16 0 0 1 16 16v136a16 16 0 0 1-16 16H67a16 16 0 0 1-16-16V134a16 16 0 0 1 16-16z"
              fill={brand.tint}
              {...line}
            />
            <Path d="M55 124l116 92 116-92M56 281l84-90M286 281l-84-90" fill="none" {...line} />
          </>
        ) : (
          <>
            <Path
              d="M51 158L171 78l120 80v112a16 16 0 0 1-16 16H67a16 16 0 0 1-16-16z"
              fill={brand.outline}
              {...line}
            />
            <Rect fill={colors.card} height={190} rx={16} width={204} x={69} y={30} {...line} />
            <Path
              d="M51 158l120 74 120-74v112a16 16 0 0 1-16 16H67a16 16 0 0 1-16-16z"
              fill={brand.tint}
              {...line}
            />
            <Path d="M56 281l84-68M286 281l-84-68" fill="none" {...line} />
            <SvgText
              fill={brand.rosaProfundo}
              fontFamily={typeFaces.semibold}
              fontSize={14}
              textAnchor="middle"
              x={middle}
              y={59.5}
            >
              Emma Pilates Studio
            </SvgText>
            {["Confirma tu correo", "para activar tu cuenta"].map((words, index) => (
              <SvgText
                fill={colors.text}
                fontFamily={typeFaces.semibold}
                fontSize={16}
                key={words}
                textAnchor="middle"
                x={middle}
                y={86 + index * 21.6}
              >
                {words}
              </SvgText>
            ))}
            <Rect fill={rosa[600]} height={34.5} rx={10} width={155} x={middle - 77.5} y={125.5} />
            <SvgText
              fill={colors.onPrimary}
              fontFamily={typeFaces.semibold}
              fontSize={14}
              textAnchor="middle"
              x={middle}
              y={147.5}
            >
              Confirmar mi correo
            </SvgText>
          </>
        )}
      </Svg>
      {bounced ? (
        <View
          style={[
            styles.alert,
            {
              borderRadius: 28 * scale,
              height: 56 * scale,
              left: 143 * scale,
              top: 50 * scale,
              width: 56 * scale,
            },
          ]}
        >
          <Glyph color={brand.rosaProfundo} name="alert" size={30 * scale} strokeWidth={1.6} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  alert: {
    alignItems: "center",
    backgroundColor: colors.card,
    justifyContent: "center",
    position: "absolute",
  },
  drawing: { left: 0, position: "absolute", top: 0 },
});
