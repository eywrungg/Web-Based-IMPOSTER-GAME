import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  ReactNode,
} from 'react';
import { Icon, type IconName } from './icons';
import { cn } from './utils';

type ScreenProps = {
  children: ReactNode;
  className?: string;
  containerClassName?: string;
  width?: 'narrow' | 'regular' | 'wide';
  align?: 'top' | 'center';
};

export function Screen({
  children,
  className,
  containerClassName,
  width = 'regular',
  align = 'top',
}: ScreenProps) {
  const widthClass =
    width === 'narrow'
      ? 'max-w-4xl'
      : width === 'wide'
        ? 'max-w-7xl'
        : 'max-w-6xl';

  return (
    <div className={cn('relative min-h-screen overflow-hidden bg-ink-950 text-white', className)}>
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 top-[-5rem] h-80 w-80 rounded-full bg-[radial-gradient(circle_at_center,rgba(245,158,11,0.35),rgba(245,158,11,0)_70%)] blur-3xl" />
        <div className="absolute right-[-6rem] top-[18%] h-96 w-96 rounded-full bg-[radial-gradient(circle_at_center,rgba(251,191,36,0.26),rgba(251,191,36,0)_70%)] blur-3xl" />
        <div className="absolute bottom-[-7rem] left-[28%] h-[26rem] w-[26rem] rounded-full bg-[radial-gradient(circle_at_center,rgba(251,146,60,0.24),rgba(251,146,60,0)_72%)] blur-3xl" />
        <div className="screen-grid absolute inset-0 opacity-40" />
      </div>

      <div
        className={cn(
          'relative z-10 flex min-h-screen px-4 py-4 sm:px-6 sm:py-6 lg:px-10',
          align === 'center' ? 'items-center' : 'items-start',
        )}
      >
        <div className={cn('mx-auto w-full', widthClass, containerClassName)}>{children}</div>
      </div>
    </div>
  );
}

type PanelProps = HTMLAttributes<HTMLDivElement> & {
  tone?: 'default' | 'soft' | 'danger' | 'success';
};

export function Panel({ className, tone = 'default', ...props }: PanelProps) {
  const toneClass =
    tone === 'danger'
      ? 'border-red-400/30 bg-red-500/[0.08]'
      : tone === 'success'
        ? 'border-emerald-400/30 bg-emerald-500/[0.08]'
        : tone === 'soft'
          ? 'border-white/10 bg-white/[0.04]'
          : 'border-amber-300/20 bg-white/[0.06]';

  return (
    <div
      className={cn(
        'rounded-[28px] border backdrop-blur-xl shadow-[0_24px_80px_rgba(0,0,0,0.28)]',
        toneClass,
        className,
      )}
      {...props}
    />
  );
}

type PageHeaderProps = {
  step?: string;
  title: string;
  description: string;
  aside?: ReactNode;
};

export function PageHeader({ step, title, description, aside }: PageHeaderProps) {
  return (
    <div className="mb-6 flex flex-col gap-5 lg:mb-8 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-3xl">
        {step && (
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/25 bg-amber-300/10 px-3 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-amber-200">
            {step}
          </div>
        )}
        <h1 className="mt-4 max-w-4xl font-display text-4xl leading-[0.92] text-white sm:text-5xl lg:text-6xl">
          {title}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300 sm:text-base">
          {description}
        </p>
      </div>
      {aside ? <div className="w-full max-w-md">{aside}</div> : null}
    </div>
  );
}

type ButtonTone = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: ButtonTone;
  icon?: IconName;
  iconRight?: IconName;
};

export function Button({
  children,
  className,
  tone = 'primary',
  icon,
  iconRight,
  ...props
}: ButtonProps) {
  const toneClass =
    tone === 'danger'
      ? 'border border-red-400/20 bg-[linear-gradient(135deg,#dc2626,#991b1b)] text-white shadow-[0_16px_40px_rgba(153,27,27,0.38)]'
      : tone === 'success'
        ? 'border border-emerald-400/20 bg-[linear-gradient(135deg,#10b981,#047857)] text-white shadow-[0_16px_40px_rgba(4,120,87,0.34)]'
        : tone === 'secondary'
          ? 'border border-white/12 bg-white/[0.05] text-white hover:border-amber-300/30 hover:bg-white/[0.08]'
          : tone === 'ghost'
            ? 'border border-transparent bg-transparent text-slate-300 hover:bg-white/[0.05] hover:text-white'
            : 'border border-amber-200/30 bg-[linear-gradient(135deg,#fbbf24,#f97316)] text-stone-950 shadow-[0_18px_48px_rgba(249,115,22,0.35)]';

  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold transition duration-300 hover:-translate-y-0.5 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50',
        toneClass,
        className,
      )}
      {...props}
    >
      {icon ? <Icon name={icon} className="h-4 w-4" /> : null}
      <span>{children}</span>
      {iconRight ? <Icon name={iconRight} className="h-4 w-4" /> : null}
    </button>
  );
}

type BackButtonProps = {
  onClick: () => void;
  label?: string;
};

export function BackButton({ onClick, label = 'Back' }: BackButtonProps) {
  return (
    <Button onClick={onClick} tone="secondary" icon="arrow-left" className="px-4 py-2.5">
      {label}
    </Button>
  );
}

type ProgressBarProps = {
  label: string;
  current: number;
  total: number;
  accent?: 'amber' | 'red' | 'emerald';
};

export function ProgressBar({
  label,
  current,
  total,
  accent = 'amber',
}: ProgressBarProps) {
  const percentage = total === 0 ? 0 : Math.max(0, Math.min(100, (current / total) * 100));
  const accentClass =
    accent === 'red'
      ? 'from-red-500 via-red-400 to-orange-300'
      : accent === 'emerald'
        ? 'from-emerald-500 via-emerald-400 to-lime-300'
        : 'from-amber-300 via-amber-400 to-orange-400';

  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-xs uppercase tracking-[0.18em] text-slate-400">
        <span>{label}</span>
        <span className="font-semibold text-white">
          {current} / {total}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/8">
        <div
          className={cn('h-full rounded-full bg-linear-to-r transition-all duration-500', accentClass)}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

type StatCardProps = {
  icon: IconName;
  label: string;
  value: string | number;
  accent?: string;
  className?: string;
};

export function StatCard({
  icon,
  label,
  value,
  accent = 'text-amber-300',
  className,
}: StatCardProps) {
  return (
    <Panel tone="soft" className={cn('p-4', className)}>
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05] text-slate-200">
        <Icon name={icon} className="h-5 w-5" />
      </div>
      <div className={cn('font-display text-3xl leading-none', accent)}>{value}</div>
      <div className="mt-2 text-xs uppercase tracking-[0.18em] text-slate-400">{label}</div>
    </Panel>
  );
}

type NoticeProps = {
  icon: IconName;
  title: string;
  body: string;
  tone?: 'info' | 'warning' | 'danger' | 'success';
  className?: string;
};

export function Notice({
  icon,
  title,
  body,
  tone = 'info',
  className,
}: NoticeProps) {
  const toneClass =
    tone === 'danger'
      ? 'border-red-400/30 bg-red-500/[0.08] text-red-100'
      : tone === 'success'
        ? 'border-emerald-400/30 bg-emerald-500/[0.08] text-emerald-100'
        : tone === 'warning'
          ? 'border-amber-300/30 bg-amber-400/[0.08] text-amber-100'
          : 'border-sky-400/30 bg-sky-500/[0.08] text-sky-100';

  return (
    <div className={cn('rounded-2xl border p-4', toneClass, className)}>
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-black/10">
          <Icon name={icon} className="h-5 w-5" />
        </div>
        <div>
          <div className="text-sm font-semibold">{title}</div>
          <div className="mt-1 text-sm leading-6 opacity-85">{body}</div>
        </div>
      </div>
    </div>
  );
}

type IconBadgeProps = {
  icon: IconName;
  className?: string;
  iconClassName?: string;
};

export function IconBadge({ icon, className, iconClassName }: IconBadgeProps) {
  return (
    <div
      className={cn(
        'flex h-14 w-14 items-center justify-center rounded-[22px] border border-white/12 bg-white/[0.05] text-amber-200',
        className,
      )}
    >
      <Icon name={icon} className={cn('h-6 w-6', iconClassName)} />
    </div>
  );
}
