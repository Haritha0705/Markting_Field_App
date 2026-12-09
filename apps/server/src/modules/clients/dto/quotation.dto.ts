import {
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsPositive,
  IsNotEmpty,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { Nationality, PayoutFrequency } from '../enums/client.enums';

export class CreateQuotationDto {
  @IsString()
  @IsOptional()
  clientName?: string;

  @IsString()
  @IsNotEmpty({ message: 'Telephone number is required' })
  @Matches(/^\+?[0-9][0-9 -]{8,14}$/, {
    message: 'Enter a valid telephone number',
  })
  telephone: string;

  @IsString()
  @IsOptional()
  address?: string;

  @IsDateString({}, { message: 'Enter a valid "valid until" date' })
  validUntil: string;

  @IsEnum(PayoutFrequency)
  @IsOptional()
  payoutFrequency?: PayoutFrequency;

  @IsEnum(Nationality)
  @IsOptional()
  nationality?: Nationality;

  @IsNumber()
  @IsPositive({ message: 'Investment amount must be greater than 0' })
  investmentAmount: number;

  @IsString()
  @IsOptional()
  propertyNumber?: string;

  @IsString()
  @IsOptional()
  propertyPlanNumber?: string;

  @IsInt()
  @Min(1)
  @IsOptional()
  periodValue?: number;

  @IsIn(['months', 'years'])
  @IsOptional()
  periodUnit?: string;
}

export class ApproveQuotationDto {
  /** Yearly rate %. Defaults to the payout type's default rate when omitted. */
  @IsNumber()
  @Min(0)
  @Max(100)
  @IsOptional()
  ratePercentage?: number;

  @IsString()
  @IsOptional()
  adminNotes?: string;
}

export class RejectQuotationDto {
  @IsString()
  @IsOptional()
  adminNotes?: string;
}
