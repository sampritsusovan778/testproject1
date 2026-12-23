import { notFound } from "next/navigation";
import { RoleLoginClient } from "@/components/RoleLoginClient";

export const dynamic = "force-dynamic";

const ROLE_PARAM_MAP = {
  trainee: "TRAINEE",
  trainer: "TRAINER",
  admin: "ADMIN",
} as const;

export default async function LoginRolePage({
  params,
}: {
  params: Promise<{ role: string }>;
}) {
  const { role } = await params;
  const normalized = role.toLowerCase() as keyof typeof ROLE_PARAM_MAP;
  const mappedRole = ROLE_PARAM_MAP[normalized];
  if (!mappedRole) notFound();

  return <RoleLoginClient role={mappedRole} />;
}
