import React from 'react';
import { cn } from '@/lib/utils';

interface PageContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  size?: 'default' | 'narrow' | 'article' | 'wide' | 'full';
  as?: React.ElementType;
}

export function PageContainer({
  children,
  className,
  size = 'default',
  as: Component = 'div',
  ...props
}: PageContainerProps) {
  const sizeClasses = {
    narrow: 'max-w-4xl',
    default: 'max-w-6xl',
    article: 'max-w-5xl',
    wide: 'max-w-7xl',
    full: 'max-w-full',
  };

  return (
    <Component
      className={cn(
        'container site-container py-8 md:py-12 w-full',
        sizeClasses[size],
        className
      )}
      {...props}
    >
      {children}
    </Component>
  );
}
