import { HealthPauseDetailScreen } from "../health-pause/health-pause-detail-screen";
import { HealthPauseReviewScreen } from "../health-pause/health-pause-review-screen";
import { ChangeHealthPauseScreen, HealthPauseScreen } from "../health-pause/health-pause-screen";

/** Follow-up 347: a health pause already given, from her file or from Pausas. */
export const healthPauseScreens = {
  HealthPauseDetail: HealthPauseDetailScreen,
  ChangeHealthPause: ChangeHealthPauseScreen,
  HealthPauseReview: HealthPauseReviewScreen,
};

/** Giving one starts only from her file, for the Administrator and the Coordinator. */
export const grantPauseScreens = { HealthPause: HealthPauseScreen, ...healthPauseScreens };
