import { APP_NAME } from "@shirtstudio/shared";

export default function HomePage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-8">
      <h1 className="text-4xl font-semibold tracking-tight">{APP_NAME}</h1>
    </main>
  );
}
