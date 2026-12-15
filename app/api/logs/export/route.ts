import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { exportFilterSchema } from "@/lib/validations";
import { getTransactionsForExport } from "@/models/transaction";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const parsed = exportFilterSchema.safeParse({
    type: searchParams.get("type") ?? "all",
    from: searchParams.get("from") ?? "",
    to: searchParams.get("to") ?? "",
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid filter parameters",
        details: parsed.error.issues.map((i) => i.message),
      },
      { status: 400 }
    );
  }

  const payload = await getTransactionsForExport({
    type: parsed.data.type,
    from: parsed.data.from || undefined,
    to: parsed.data.to || undefined,
  });

  return NextResponse.json(payload, {
    status: 200,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
