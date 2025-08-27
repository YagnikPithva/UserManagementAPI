import { IsEmail, IsEnum, IsNotEmpty, Length, IsOptional } from "class-validator";
import { Column, Entity, Index, ObjectId, ObjectIdColumn, CreateDateColumn, UpdateDateColumn } from "typeorm";

export enum UserRole {
    ADMIN = "admin",
    STAFF = "staff",
}

@Entity()
@Index("email_unique", ["email"], { unique: true })
@Index("name_index", ["name"])
@Index("country_index", ["country"])
@Index("role_index", ["role"])
@Index("created_at_index", ["createdAt"])

export class User {

    @ObjectIdColumn()
    id: ObjectId = new ObjectId() as any;

    @Column()
    @IsNotEmpty({ message: "Name is required" })
    @Length(2, 50, { message: "Name must be between 2 and 50 characters" })
    name: string = "";

    @Column()
    @IsEmail({}, { message: "Invalid email format" })
    @IsNotEmpty({ message: "Email is required" })
    email: string = "";

    @Column()
    @IsNotEmpty({ message: "Password is required" })
    @Length(6, 100, { message: "Password must be at least 6 characters" })
    password: string = "";

    @Column({ type: "enum", enum: UserRole, default: UserRole.STAFF })
    @IsEnum(UserRole, { message: "Role must be either admin or staff" })
    role: UserRole = UserRole.STAFF;

    @Column({ nullable: true })
    @IsOptional()
    @Length(10, 15, { message: "Phone must be between 10 and 15 characters" })
    phone: string = "";

    @Column({ nullable: true })
    @IsOptional()
    @Length(2, 50, { message: "City must be between 2 and 50 characters" })
    city: string = "";

    @Column({ nullable: true })
    @IsOptional()
    @Length(2, 50, { message: "Country must be between 2 and 50 characters" })
    country: string = "";

    @CreateDateColumn()
    createdAt: Date = new Date();

    @UpdateDateColumn()
    updatedAt: Date = new Date();

    // Virtual method to get user without password
    toJSON() {
        const obj = { ...this } as any;
        delete obj.password;
        return obj;
    }
}
