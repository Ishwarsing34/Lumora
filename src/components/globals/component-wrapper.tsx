import React from "react";

export const ComponentWrapper = ({
  children,
}: {
  children: React.ReactNode;
}) => (
  <div className="relative min-h-[calc(100vh-64px)] max-md:mt-14">
    {children}
  </div>
);
