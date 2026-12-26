/**
 * 1A: where the receipt stands while a payment is reviewed. From 1024 px it
 * takes the panel's left side, title included, in the room that
 * `DetailColumn` and `SidePanel` keep for it (`receipt`); on a tablet held
 * upright, the left side of a card under the page's title; on the phone it
 * comes after the amount.
 */
export const reviewCardClass =
  "flex flex-1 flex-col gap-3.5 min-[700px]:max-md:relative min-[700px]:max-md:min-h-[736px] min-[700px]:max-md:flex-none min-[700px]:max-md:rounded-tarjeta min-[700px]:max-md:border min-[700px]:max-md:border-borde min-[700px]:max-md:bg-superficie min-[700px]:max-md:p-[18px] min-[700px]:max-md:pl-[385px]";

const standing =
  "min-[700px]:absolute min-[700px]:top-[18px] min-[700px]:left-[18px] min-[700px]:max-md:h-[700px] min-[700px]:max-md:w-[341px]";
const inColumn = "md:top-5 md:left-5 md:h-[560px] md:w-[274px]";
const overPage = "md:bottom-[18px] md:w-[360px]";

export const receiptPlaceClass = (column: boolean) =>
  `${standing} ${column ? inColumn : overPage}`;
