import React from 'react';
import { motion } from 'framer-motion';

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  iconBg = 'bg-[#FAF3E8]',
  iconColor = 'text-[#9F8566]',
  trend,
  className = '',
}) {
  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2 }}
      className={`card hover:shadow-card-hover hover:border-[#9F8566]/55 transition-all duration-200 ${className}`}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-bold uppercase tracking-wider text-[#645D54]">{title}</span>
        {Icon && (
          <div className={`w-10 h-10 rounded-xl ${iconBg} ${iconColor} flex items-center justify-center shadow-sm`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
      <div className="flex items-baseline gap-2">
        <h4 className="text-2xl font-black text-[#1C1814] font-mono tracking-tight">{value}</h4>
        {trend && (
          <span className="text-[11px] font-bold text-[#359449] bg-[#F3FBF3] border border-[#57C76F]/30 px-2 py-0.5 rounded-full">
            {trend}
          </span>
        )}
      </div>
      {subtitle && <p className="text-xs text-[#645D54] mt-1.5">{subtitle}</p>}
    </motion.div>
  );
}
