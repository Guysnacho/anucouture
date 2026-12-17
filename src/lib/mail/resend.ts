import { Resend, type ErrorResponse } from "resend";

export class MailError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export const resendClient = (key: string) => new Resend(key);

type Result<T> = { data: T; error: null } | { data: null; error: ErrorResponse };

/** Unwraps a Resend result, waiting and retrying once if rate limited. */
export async function call<T>(request: () => Promise<Result<T>>): Promise<T> {
  let result = await request();
  if (result.error?.statusCode === 429) {
    await new Promise((resolve) => setTimeout(resolve, 1100));
    result = await request();
  }
  if (result.error) throw new MailError(result.error.message, result.error.statusCode ?? 502);
  return result.data;
}
