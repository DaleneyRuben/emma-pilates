import type { AdminClientDto } from "@pilates/api-contracts";
import { addDays, boliviaToday } from "../../lib/bolivia-time";

// FIX-091 (W8 A): «Por vencer», the 3 days of her own renewal reminder.
export const endsSoon = (client: AdminClientDto): boolean =>
  client.subscriptionStatus === "active" &&
  client.planEndsOn !== null &&
  client.planEndsOn <= addDays(boliviaToday(), 3);
