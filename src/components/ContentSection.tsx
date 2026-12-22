"use client";

import { ReactNode } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface ContentSectionProps {
  id: string;
  title: string;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function ContentSection({
  id,
  title,
  icon,
  children,
  className,
}: ContentSectionProps) {
  return (
    <section id={id} className={cn("scroll-mt-24 mb-16", className)}>
      <div className="animate-fade-in-up">
        <Card className="border-0 shadow-soft">
          <CardHeader>
            {/* A real heading, so search engines and screen readers see the page's sections. */}
            <h2 className="flex items-center gap-3 text-2xl font-semibold leading-none tracking-tight">
              {icon && <span className="text-primary" aria-hidden>{icon}</span>}
              {title}
            </h2>
          </CardHeader>
          <CardContent className="prose prose-lg max-w-none">
            {children}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
