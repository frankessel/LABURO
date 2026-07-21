import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  backTo?: string;
  onBack?: () => void;
}

export function PageHeader({ title, subtitle, backTo = "/dashboard", onBack }: PageHeaderProps) {
  const navigate = useNavigate();
  return (
    <div className="flex items-center gap-4 p-4 border-b border-border bg-card">
      <button
        onClick={() => {
          if (onBack) {
            onBack();
            return;
          }
          navigate(backTo);
        }}
        className="p-3 rounded-lg bg-secondary hover:bg-secondary/80 transition-colors"
      >
        <ArrowLeft className="w-6 h-6 text-foreground" />
      </button>
      <div>
        <h1 className="text-xl font-bold text-primary font-mono uppercase tracking-wider">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        )}
      </div>
    </div>
  );
}
