import type { DefaultSession } from "next-auth";
import type { UserRole } from "@/lib/validations";

declare module "next-auth" {
  interface User {
    id: string;
    name: string;
    username: string;
    role: UserRole;
  }

  interface Session {
    user: {
      id: string;
      name: string;
      username: string;
      role: UserRole;
    } & DefaultSession["user"];
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    id?: string;
    username?: string;
    role?: UserRole;
  }
}
