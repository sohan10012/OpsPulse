export function Card({ children, className = '' }) {
  return (
    <div className={`rounded-lg border border-[#1F2937] bg-[#111827] ${className}`}>
      {children}
    </div>
  );
}

export function CardHeader({ title, description, action, className = '' }) {
  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 border-b border-[#1F2937] px-5 py-4 ${className}`}>
      <div>
        <h2 className="text-[15px] font-semibold text-[#F8FAFC]">{title}</h2>
        {description && <p className="mt-0.5 text-xs text-[#94A3B8]">{description}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}

export function CardBody({ children, className = '' }) {
  return <div className={`p-5 ${className}`}>{children}</div>;
}
