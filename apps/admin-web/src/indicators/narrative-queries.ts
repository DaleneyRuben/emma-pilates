import {
  askNarrativeQuestion,
  type NarrativeQuestionDto,
} from "@pilates/api-contracts";
import { adminFetch } from "../api/fetcher";

export const askNarrativeQuestionRequest = (input: {
  month: string;
  question: string;
}) =>
  askNarrativeQuestion(input, undefined, adminFetch).then(
    (response) => response.data as NarrativeQuestionDto,
  );
