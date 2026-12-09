import { Length, Matches } from 'class-validator';

/** The 6-digit code emailed to the client. */
export class VerifyEmailCodeDto {
  @Length(6, 6)
  @Matches(/^\d{6}$/, { message: 'The code must be 6 digits' })
  code: string;
}
