import { IsEmail, IsNotEmpty, IsString, MinLength, IsOptional, IsInt, IsArray } from 'class-validator';

export class RegisterDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(6)
  password!: string;

  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsNotEmpty()
  department!: string;

  @IsInt()
  year!: number;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  skills?: string[];
}
