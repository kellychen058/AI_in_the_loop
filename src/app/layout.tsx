import { AppHeader } from "@/components/AppHeader";
import { SignIn } from "@/components/TeamAccess";
import { PersonaProvider } from "@/context/PersonaContext";
import { getSession } from "@/lib/auth";
import { teamMode } from "@/lib/teamStore";
import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
	title: "The Living Handshake — AI-in-the-Loop Planner",
	description: "AI drafts in blueprint; two humans sign in ink; only then does the calendar lock open."
};

export default async function RootLayout({
	children
}: Readonly<{
	children: React.ReactNode;
}>) {
	const team = teamMode();
	const session = team ? await getSession() : null;
	return (
		<html lang="en">
			<body className="min-h-screen bg-[#F7F6F2] text-[#111827]">
				{team && !session ? (
					<Suspense>
						<SignIn />
					</Suspense>
				) : (
					<PersonaProvider session={session}>
						<AppHeader />
						<main className="mx-auto max-w-[1380px] px-4 py-5 sm:px-6">{children}</main>
					</PersonaProvider>
				)}
			</body>
		</html>
	);
}
