import {
  IsArray,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class NomineeDto {
  @IsNumber()
  nomineeNumber: number;

  @IsString()
  fullName: string;

  @IsString()
  @IsOptional()
  relationship?: string;

  @IsString()
  @IsOptional()
  nicPassport?: string;

  @IsString()
  @IsOptional()
  @ValidateIf((_, v) => v !== '' && v != null)
  @Matches(/^\+?[0-9 ]{9,15}$/, { message: 'Enter a valid nominee mobile number' })
  mobileNumber?: string;

  @IsString()
  @IsOptional()
  address?: string;

  @IsNumber()
  @IsOptional()
  profitPercentage?: number;

  @IsString()
  @IsOptional()
  transferReason?: string;
}

export class UpdateNomineesDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => NomineeDto)
  nominees: NomineeDto[];
}
