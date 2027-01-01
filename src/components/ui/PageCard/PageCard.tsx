import type { ReactNode } from "react";

const PageCard = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <main className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-12">
    <h1 className="text-3xl font-semibold text-text">{title}</h1>
    {children}
  </main>
);

export default PageCard;
