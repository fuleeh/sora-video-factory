import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { getDownloadDir } from "@/lib/state";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const downloadDir = getDownloadDir();
  const videoPath = path.join(downloadDir, `${id}.mp4`);

  if (!fs.existsSync(videoPath)) {
    return NextResponse.json({ error: "Video not found" }, { status: 404 });
  }

  const buffer = fs.readFileSync(videoPath);

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "video/mp4",
      "Content-Length": buffer.length.toString(),
      "Content-Disposition": `attachment; filename="${id}.mp4"`,
    },
  });
}
