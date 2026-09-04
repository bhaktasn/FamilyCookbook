import { MailPlus } from "lucide-react";
import { acceptInvite } from "@/lib/actions";

export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const action = acceptInvite.bind(null, token);

  return (
    <div className="mx-auto mt-10 max-w-lg panel seam-top p-8 text-center">
      <span className="icon-badge mx-auto !h-14 !w-14">
        <MailPlus size={26} />
      </span>
      <h1 className="mt-5 text-3xl font-black">Join this family cookbook</h1>
      <p className="mt-3 text-[#6e4329]">
        Accepting adds your account to the invited family. Sign in first if you have not already.
      </p>
      <form action={action} className="mt-6">
        <button className="btn btn-primary">Accept invite</button>
      </form>
    </div>
  );
}
