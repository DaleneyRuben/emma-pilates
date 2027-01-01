import { NoticeRow } from "./notice-row";

/** A request's failure above the form's button: the one failure notice of both apps (rule R07). */
export function FailureBox({ message, testID }: { message: string; testID?: string }) {
  return <NoticeRow danger message={message} testID={testID} />;
}
