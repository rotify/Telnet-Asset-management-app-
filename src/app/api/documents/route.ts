import { NextResponse } from "next/server";
import { API_BASE_URL } from "@/lib/config";


export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");

  if (!authHeader) {
    return NextResponse.json(
      { message: "Missing Authorization header." },
      { status: 401 }
    );
  }

  try {
    const upstream = await fetch(`${API_BASE_URL}/documents/`, {
      headers: { Authorization: authHeader, Accept: "application/json" },
      cache: "no-store",
    });

    const data = await upstream.json().catch(() => null);
    if (data === null) {
      return NextResponse.json(
        { message: `The documents service answered with an error (${upstream.status}).` },
        { status: upstream.status >= 400 ? upstream.status : 502 }
      );
    }
    return NextResponse.json(data, { status: upstream.status });
  } catch {
    return NextResponse.json(
      { message: "Couldn't reach the documents service. Check API_BASE_URL." },
      { status: 502 }
    );
  }
}


export async function POST(request: Request) {
  const authHeader = request.headers.get("authorization");

  if (!authHeader) {
    return NextResponse.json(
      { message: "Missing Authorization header." },
      { status: 401 }
    );
  }

  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();

    const upstream = await fetch(`${API_BASE_URL}/documents/`, {
      method: "POST",
      headers: { Authorization: authHeader, Accept: "application/json" },
      body: formData,
      cache: "no-store",
    });

    const data = await upstream.json().catch(() => ({}));
    return NextResponse.json(data, { status: upstream.status });
  }

  const body = await request.json().catch(() => ({}));

  const upstream = await fetch(`${API_BASE_URL}/documents/`, {
    method: "POST",
    headers: {
      Authorization: authHeader,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });

  const data = await upstream.json().catch(() => ({}));

  return NextResponse.json(data, { status: upstream.status });
}
