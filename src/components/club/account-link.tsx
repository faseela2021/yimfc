import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { useSession } from "@/hooks/use-account";

/**
 * Header link to /auth, which shows the forms or, once signed in, the person's membership.
 * Passes its other props on, so it can be the child of `<Button asChild>`.
 */
export function AccountLink({
  signedOutLabel,
  ...props
}: {
  signedOutLabel: string;
  className?: string;
}) {
  const session = useSession();
  return (
    <Link to="/auth" {...props}>
      {session ? "My account" : signedOutLabel} <ArrowUpRight />
    </Link>
  );
}
