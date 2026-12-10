import { cn } from '@/lib/utils'

/* ---------- Button ---------- */

const buttonBase =
  'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-50'

const buttonVariantClasses = {
  default: 'bg-primary text-primary-foreground hover:bg-primary/90',
  secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
  outline: 'border border-border bg-background text-foreground hover:bg-muted',
  ghost: 'text-foreground hover:bg-muted',
}

const buttonSizeClasses = {
  default: 'h-10 px-4 py-2',
  sm: 'h-9 px-3',
  icon: 'size-10',
  'icon-sm': 'size-8',
}

export function buttonVariants({ variant = 'default', size = 'default', className } = {}) {
  return cn(buttonBase, buttonVariantClasses[variant], buttonSizeClasses[size], className)
}

export function Button({ variant, size, className, type = 'button', ...props }) {
  return <button type={type} className={buttonVariants({ variant, size, className })} {...props} />
}

export function ButtonIcon({ icon: Icon, className }) {
  return <Icon aria-hidden="true" className={cn('size-4', className)} />
}

export const ButtonEndIcon = ButtonIcon

/* ---------- Badge ---------- */

const badgeVariantClasses = {
  default: 'bg-primary text-primary-foreground',
  secondary: 'bg-secondary text-secondary-foreground',
  outline: 'border border-border text-foreground',
}

export function Badge({ variant = 'default', className, ...props }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-semibold',
        badgeVariantClasses[variant],
        className
      )}
      {...props}
    />
  )
}

/* ---------- Card ---------- */

export function Card({ className, ...props }) {
  return (
    <div
      className={cn(
        'flex flex-col gap-6 rounded-xl border border-border bg-card py-6 text-card-foreground shadow-sm',
        className
      )}
      {...props}
    />
  )
}

export function CardHeader({ className, ...props }) {
  return <div className={cn('flex flex-col gap-1.5 px-6', className)} {...props} />
}

export function CardTitle({ className, ...props }) {
  return (
    <h3
      className={cn('text-lg font-semibold leading-none tracking-tight', className)}
      {...props}
    />
  )
}

export function CardDescription({ className, ...props }) {
  return <p className={cn('text-sm text-muted-foreground', className)} {...props} />
}

export function CardContent({ className, ...props }) {
  return <div className={cn('px-6', className)} {...props} />
}

/* ---------- Avatar ---------- */

export function Avatar({ size = 'default', className, ...props }) {
  return (
    <span
      className={cn(
        'relative flex shrink-0 overflow-hidden rounded-full',
        size === 'sm' ? 'size-8' : 'size-10',
        className
      )}
      {...props}
    />
  )
}

export function AvatarFallback({ className, ...props }) {
  return (
    <span
      className={cn(
        'flex size-full items-center justify-center rounded-full bg-muted text-xs font-medium text-foreground',
        className
      )}
      {...props}
    />
  )
}

/* ---------- Form pieces ---------- */

export function Field({ className, ...props }) {
  return <div className={cn('flex flex-col gap-2', className)} {...props} />
}

export function FieldLabel({ className, ...props }) {
  return <label className={cn('text-sm font-medium leading-none', className)} {...props} />
}

export const Label = FieldLabel

export function FieldDescription({ className, ...props }) {
  return <p className={cn('text-xs text-muted-foreground', className)} {...props} />
}

export function Input({ className, type = 'text', ...props }) {
  return (
    <input
      type={type}
      className={cn(
        'flex h-10 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    />
  )
}

export function Checkbox({ className, ...props }) {
  return (
    <input
      type="checkbox"
      className={cn('size-4 cursor-pointer rounded accent-primary', className)}
      {...props}
    />
  )
}

export function Separator({ className, ...props }) {
  return <div role="separator" className={cn('h-px w-full bg-border', className)} {...props} />
}

export function InputGroup({ className, ...props }) {
  return (
    <div
      className={cn(
        'flex h-10 w-full items-center rounded-lg border border-border bg-background focus-within:outline-2 focus-within:outline-primary',
        className
      )}
      {...props}
    />
  )
}

export function InputGroupAddon({ className, ...props }) {
  return <div className={cn('flex items-center pl-3', className)} {...props} />
}

export function InputGroupAddonIcon({ icon: Icon, className }) {
  return <Icon aria-hidden="true" className={cn('size-4 text-muted-foreground', className)} />
}

export function InputGroupInput({ className, ...props }) {
  return (
    <input
      className={cn(
        'h-full min-w-0 flex-1 bg-transparent px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground',
        className
      )}
      {...props}
    />
  )
}

/* ---------- Alert ---------- */

const alertVariantClasses = {
  default: 'border-border bg-card text-card-foreground',
  destructive: 'border-destructive/30 bg-destructive/10 text-destructive',
  success: 'border-primary/30 bg-accent text-accent-foreground',
}

export function Alert({ variant = 'default', className, ...props }) {
  return (
    <div
      role="alert"
      className={cn(
        'relative w-full rounded-lg border px-4 py-3 text-sm',
        alertVariantClasses[variant],
        className
      )}
      {...props}
    />
  )
}

export function AlertTitle({ className, ...props }) {
  return <p className={cn('mb-1 font-medium', className)} {...props} />
}

export function AlertDescription({ className, ...props }) {
  return <div className={cn('text-sm', className)} {...props} />
}

/* ---------- Link and Progress ---------- */

export function Link({ variant, className, ...props }) {
  return (
    <a
      className={cn(
        'text-sm font-medium hover:underline',
        variant === 'primary' && 'text-primary',
        className
      )}
      {...props}
    />
  )
}

export function Progress({ value = 0, className }) {
  const safeValue = Math.min(100, Math.max(0, value))

  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={safeValue}
      className={cn('h-2 w-full overflow-hidden rounded-full bg-muted', className)}
    >
      <div
        className="h-full rounded-full bg-primary transition-all"
        style={{ width: `${safeValue}%` }}
      />
    </div>
  )
}

/* ---------- Table ---------- */

export function Table({ className, ...props }) {
  return <div className={cn('relative w-full overflow-x-auto', className)} {...props} />
}

export function TableElement({ className, ...props }) {
  return <table className={cn('w-full caption-bottom text-sm', className)} {...props} />
}

export function TableHeader({ className, ...props }) {
  return <thead className={cn('[&_tr]:border-b', className)} {...props} />
}

export function TableBody({ className, ...props }) {
  return <tbody className={cn('[&_tr:last-child]:border-0', className)} {...props} />
}

export function TableRow({ className, ...props }) {
  return (
    <tr
      className={cn('border-b border-border transition-colors hover:bg-muted/50', className)}
      {...props}
    />
  )
}

export function TableHead({ className, ...props }) {
  return (
    <th
      className={cn(
        'h-11 px-4 text-left align-middle font-medium text-muted-foreground',
        className
      )}
      {...props}
    />
  )
}

export function TableCell({ className, ...props }) {
  return <td className={cn('p-4 align-middle', className)} {...props} />
}

/* ---------- Item (list rows) ---------- */

export function ItemGroup({ className, ...props }) {
  return <div className={cn('flex flex-col', className)} {...props} />
}

export function Item({ variant = 'default', size = 'default', className, ...props }) {
  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-lg',
        variant === 'outline' && 'border border-border',
        size === 'sm' ? 'px-3 py-2.5' : 'p-4',
        className
      )}
      {...props}
    />
  )
}

export function ItemMedia({ className, ...props }) {
  return <div className={cn('shrink-0', className)} {...props} />
}

export function ItemContent({ className, ...props }) {
  return <div className={cn('flex min-w-0 flex-1 flex-col gap-0.5', className)} {...props} />
}

export function ItemTitle({ className, ...props }) {
  return <p className={cn('text-sm font-medium', className)} {...props} />
}

export function ItemDescription({ className, ...props }) {
  return <p className={cn('text-sm text-muted-foreground', className)} {...props} />
}

export function ItemSecondaryContent({ className, ...props }) {
  return <div className={cn('shrink-0', className)} {...props} />
}

export function ItemActions({ className, ...props }) {
  return <div className={cn('flex shrink-0 items-center gap-2', className)} {...props} />
}