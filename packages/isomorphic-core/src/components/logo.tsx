import cn from '@core/utils/class-names';

interface LogoProps extends React.HTMLAttributes<HTMLDivElement> {
  iconOnly?: boolean;
}

export default function Logo({ iconOnly = false, className, ...rest }: LogoProps) {
  return (
    <div className={cn('inline-flex items-center justify-center', className)} {...rest}>
      <img
        src="/ddriss/MSPAS.png"
        alt="Logo"
        className={cn(
          'h-auto w-full max-w-full object-contain',
          iconOnly
            ? 'max-h-[96px] max-w-[96px] sm:max-h-[118px] sm:max-w-[118px]'
            : 'max-w-[360px] sm:max-w-[500px] md:max-w-[660px] lg:max-w-[760px]'
        )}
      />
    </div>
  );
}
