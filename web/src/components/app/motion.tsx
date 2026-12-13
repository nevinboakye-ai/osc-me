"use client";

import { motion, type HTMLMotionProps } from "motion/react";

const container = { hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.02 } } };
const item = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] as const } } };

/** Children marked with StaggerItem fade up one after another. */
export function Stagger(p: HTMLMotionProps<"div">) {
  return <motion.div variants={container} initial="hidden" animate="show" {...p} />;
}
export function StaggerItem(p: HTMLMotionProps<"div">) {
  return <motion.div variants={item} {...p} />;
}
