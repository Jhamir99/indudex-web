// For the plate's tests: the reason a call is refused with, or undefined when
// it is not refused. Any other error is thrown on.
import { PlateError, type PlateRefusal } from "./plate-error";

export function refusal(run: () => unknown): PlateRefusal | undefined {
  try {
    run();
  } catch (error) {
    if (error instanceof PlateError) return error.reason;
    throw error;
  }
  return undefined;
}
