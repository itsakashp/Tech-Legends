/** Fixed ambient backdrop: masked dot grid and two slow-floating glows. */
export function BackgroundFX() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="dot-grid absolute inset-0 [mask-image:radial-gradient(ellipse_80%_60%_at_50%_0%,black,transparent_75%)]" />
      <div className="absolute -left-40 -top-40 size-[520px] animate-float rounded-full bg-[#945dd6] opacity-[0.16] blur-[120px] dark:opacity-25" />
      <div
        className="absolute -right-40 top-[30vh] size-[460px] animate-float rounded-full bg-[#13adc7] opacity-[0.14] blur-[120px] dark:opacity-20"
        style={{ animationDelay: "-3.5s" }}
      />
    </div>
  );
}
