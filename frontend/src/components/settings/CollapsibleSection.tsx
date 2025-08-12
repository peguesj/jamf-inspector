import React from 'react';
import { Card } from '@heroui/react';
import { motion, AnimatePresence } from 'framer-motion';

interface CollapsibleSectionProps {
  id: string;
  title: string;
  icon?: React.ComponentType<{ className?: string }>;
  isExpanded: boolean;
  onToggle: (id: string) => void;
  children: React.ReactNode;
  className?: string;
}

const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
  id,
  title,
  icon: Icon,
  isExpanded,
  onToggle,
  children,
  className = ''
}) => {
  return (
    <Card className={`overflow-hidden ${className}`}>
      {/* Header */}
      <button
        onClick={() => onToggle(id)}
        className="w-full flex items-center justify-between p-4 hover:bg-muted/50 transition-colors"
      >
        <div className="flex items-center gap-3">
          {Icon && <Icon className="text-primary" />}
          <h3 className="font-semibold text-left">{title}</h3>
        </div>
        
        <motion.div
          animate={{ rotate: isExpanded ? 90 : 0 }}
          transition={{ duration: 0.2 }}
          className="text-muted-foreground"
        >
          ▶
        </motion.div>
      </button>

      {/* Content */}
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            key="content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ 
              duration: 0.3, 
              ease: 'easeInOut',
              opacity: { duration: 0.2 }
            }}
            className="overflow-hidden"
          >
            <div className="border-t border-border">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
};

export default CollapsibleSection;