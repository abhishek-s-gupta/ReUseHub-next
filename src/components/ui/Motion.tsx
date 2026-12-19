'use client';

import type { ReactNode } from 'react';
import { motion, useReducedMotion, type HTMLMotionProps } from 'framer-motion';

export const EDITORIAL_EASE = [0.2, 0.7, 0.2, 1] as const;

export interface FadeUpProps extends HTMLMotionProps<'div'> {
  children: ReactNode;
  delay?: number;
  duration?: number;
  distance?: number;
}

/**
 * Entrance fade-up helper matching DESIGN.md:
 * 30px lift, 0.9s duration, cubic-bezier(0.2, 0.7, 0.2, 1).
 * Under prefers-reduced-motion: keeps opacity fade only (zero transform).
 */
export function FadeUp({
  children,
  delay = 0,
  duration = 0.9,
  distance = 30,
  className,
  ...props
}: FadeUpProps) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      initial={{ opacity: 0, y: prefersReduced ? 0 : distance }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: prefersReduced ? 0.35 : duration,
        delay: prefersReduced ? 0 : delay,
        ease: EDITORIAL_EASE,
      }}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export interface ScrollRevealProps extends HTMLMotionProps<'div'> {
  children: ReactNode;
  delay?: number;
  duration?: number;
  distance?: number;
}

/**
 * Once-only scroll reveal helper.
 * Under prefers-reduced-motion: opacity fade only (zero transform).
 */
export function ScrollReveal({
  children,
  delay = 0,
  duration = 0.9,
  distance = 30,
  className,
  ...props
}: ScrollRevealProps) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      initial={{ opacity: 0, y: prefersReduced ? 0 : distance }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{
        duration: prefersReduced ? 0.35 : duration,
        delay: prefersReduced ? 0 : delay,
        ease: EDITORIAL_EASE,
      }}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export interface StaggerContainerProps extends HTMLMotionProps<'div'> {
  children: ReactNode;
  staggerDelay?: number;
}

export function StaggerContainer({
  children,
  staggerDelay = 0.12,
  className,
  ...props
}: StaggerContainerProps) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 'some' }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: prefersReduced ? 0 : staggerDelay,
          },
        },
      }}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export interface StaggerItemProps extends HTMLMotionProps<'div'> {
  children: ReactNode;
  distance?: number;
}

export function StaggerItem({ children, distance = 24, className, ...props }: StaggerItemProps) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: prefersReduced ? 0 : distance },
        visible: {
          opacity: 1,
          y: 0,
          transition: {
            duration: prefersReduced ? 0.3 : 0.75,
            ease: EDITORIAL_EASE,
          },
        },
      }}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export interface FloatingCardProps extends HTMLMotionProps<'div'> {
  children: ReactNode;
  baseRotation?: number;
  offset?: number;
  duration?: number;
  delay?: number;
}

/**
 * Ambient 7-8s ease-in-out floating loop (±16px, ±3° rotation).
 * Completely static under prefers-reduced-motion.
 */
export function FloatingCard({
  children,
  baseRotation = 0,
  offset = 14,
  duration = 7.5,
  delay = 0,
  className,
  ...props
}: FloatingCardProps) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return (
      <div className={className} style={{ transform: `rotate(${baseRotation}deg)` }}>
        {children}
      </div>
    );
  }

  return (
    <motion.div
      initial={{ y: 0, rotate: baseRotation }}
      animate={{
        y: [-offset / 2, offset / 2, -offset / 2],
        rotate: [baseRotation - 1.5, baseRotation + 1.5, baseRotation - 1.5],
      }}
      transition={{
        duration,
        delay,
        ease: 'easeInOut',
        repeat: Infinity,
      }}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}
