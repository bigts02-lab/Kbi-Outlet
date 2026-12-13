import React, { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';

export const KBI_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface RevealBlockProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}

export const RevealBlock: React.FC<RevealBlockProps> = ({
  children,
  className,
  delay = 0,
  y = 20,
}) => {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.55, delay, ease: KBI_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

interface RevealStaggerGridProps {
  children: React.ReactNode;
  className?: string;
  staggerDelay?: number;
}

export const RevealStaggerGrid: React.FC<RevealStaggerGridProps> = ({
  children,
  className,
  staggerDelay = 0.06,
}) => {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.08 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: staggerDelay,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

interface RevealStaggerItemProps {
  children: React.ReactNode;
  className?: string;
}

export const RevealStaggerItem: React.FC<RevealStaggerItemProps> = ({
  children,
  className,
}) => {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 18 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.48, ease: KBI_EASE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

interface ParallaxMediaProps {
  children: React.ReactNode;
  className?: string;
  range?: number;
}

export const ParallaxMedia: React.FC<ParallaxMediaProps> = ({
  children,
  className,
  range = 24,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [-range, range]);

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div ref={ref} className={`overflow-hidden ${className ?? ''}`}>
      <motion.div style={{ y }} className="h-full w-full scale-[1.06]">
        {children}
      </motion.div>
    </div>
  );
};
