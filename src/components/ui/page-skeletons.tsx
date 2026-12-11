import type { ReactNode } from "react";

function Blocks({ sizes }: { sizes: string[] }) {
  return sizes.map((size, index) => (
    <span key={index} className={`skeleton-block ${size}`} />
  ));
}

function Tiles({ count, sizes }: { count: number; sizes: string[] }) {
  return Array.from({ length: count }, (_, index) => (
    <div key={index} className="skeleton-tile">
      <Blocks sizes={sizes} />
    </div>
  ));
}

export function SkeletonRegion({ children }: { children: ReactNode }) {
  return (
    <div className="skeleton-region" aria-busy="true">
      <span className="sr-only" role="status" aria-live="polite">
        Memuat data...
      </span>
      <div className="skeleton-layout" aria-hidden="true">
        {children}
      </div>
    </div>
  );
}

function PageHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="skeleton-layout">
      <Blocks sizes={["h-4 w-32", "h-12 w-96", "h-4 w-72"]} />
      {children}
    </header>
  );
}

function Toolbar() {
  return (
    <div className="skeleton-toolbar">
      <Blocks sizes={["h-11 w-64", "h-11 w-40"]} />
    </div>
  );
}

export function HomeBenchmarkStripSkeleton() {
  return (
    <div className="strip">
      <Tiles count={3} sizes={["h-5 w-32", "h-4 w-36", "h-9 w-24"]} />
    </div>
  );
}

export function HomeFeatureGridSkeleton() {
  return (
    <section className="skeleton-features">
      <Tiles
        count={3}
        sizes={["size-6", "h-6 w-36", "h-4 w-full", "h-4 w-36"]}
      />
    </section>
  );
}

export function HomeSkeleton() {
  return (
    <article className="home">
      <SkeletonRegion>
        <div className="hero">
          <PageHeader>
            <Toolbar />
          </PageHeader>
        </div>
        <HomeBenchmarkStripSkeleton />
        <HomeFeatureGridSkeleton />
      </SkeletonRegion>
    </article>
  );
}

export function HeroForecastCardSkeleton() {
  return (
    <div className="skeleton-tile">
      <div className="forecast-card-heading">
        <div className="skeleton-layout">
          <Blocks sizes={["h-5 w-32", "h-3.5 w-24"]} />
        </div>
        <Blocks sizes={["h-7 w-24 rounded-full"]} />
      </div>
      <Blocks sizes={["h-14 sm:h-16 w-40", "h-3.5 w-48"]} />
      <div className="skeleton-inset">
        <Blocks sizes={["h-4 w-full", "h-4 w-2/3"]} />
      </div>
      <div className="guides">
        <Tiles count={3} sizes={["h-4 w-20", "h-4 w-full", "h-4 w-3/4"]} />
      </div>
    </div>
  );
}

export function WeatherMetricsGridSkeleton() {
  return (
    <div className="context">
      <Tiles count={4} sizes={["size-6", "h-5 w-28", "h-5 w-24", "h-4 w-20"]} />
    </div>
  );
}

function ChartBody() {
  return (
    <>
      <Blocks sizes={["h-7 w-3/5"]} />
      <div className="inspection skeleton-inset">
        <Tiles count={4} sizes={["h-3 w-20", "h-4 w-24"]} />
      </div>
      <span className="skeleton-block chart-canvas" />
    </>
  );
}

export function TrajectoryChartCardSkeleton() {
  return (
    <div className="skeleton-layout">
      <Blocks sizes={["h-8 w-56", "h-4 w-64"]} />
      <div className="skeleton-tile">
        <ChartBody />
      </div>
    </div>
  );
}

export function HorizonStripSkeleton() {
  return (
    <div className="milestones">
      <Tiles
        count={5}
        sizes={[
          "h-4 w-16",
          "h-4 w-14",
          "h-5 w-24",
          "h-7 w-16 rounded-full",
          "h-4 w-20",
        ]}
      />
    </div>
  );
}

export function ForecastPanelsSkeleton() {
  return (
    <SkeletonRegion>
      <div className="weather-grid">
        <HeroForecastCardSkeleton />
        <WeatherMetricsGridSkeleton />
      </div>
      <TrajectoryChartCardSkeleton />
      <HorizonStripSkeleton />
    </SkeletonRegion>
  );
}

export function SimulatorWorkbenchSkeleton() {
  return (
    <SkeletonRegion>
      <section className="simulator-workbench skeleton-layout">
        <Blocks sizes={["h-8 w-72", "h-4 w-96", "h-11 w-64"]} />
        <div className="simulator-grid">
          <div className="simulator-options">
            {[4, 4, 4, 3].map((count, index) => (
              <div key={index} className="skeleton-layout">
                <Blocks sizes={["h-5 w-32"]} />
                <div className="pills">
                  <Tiles count={count} sizes={["h-5 w-2/3", "h-4 w-full"]} />
                </div>
              </div>
            ))}
          </div>
          <div className="compass-card skeleton-layout">
            <Blocks sizes={["h-7 w-44"]} />
            <div className="skeleton-compass">
              <Tiles count={9} sizes={["h-4 w-10", "h-4 w-full"]} />
            </div>
            <Blocks sizes={["h-4 w-full", "h-4 w-2/3"]} />
          </div>
        </div>
      </section>
    </SkeletonRegion>
  );
}

export function EstimatorSkeleton() {
  return (
    <article>
      <SkeletonRegion>
        <PageHeader>
          <Toolbar />
        </PageHeader>
      </SkeletonRegion>
      <ForecastPanelsSkeleton />
      <SimulatorWorkbenchSkeleton />
    </article>
  );
}

export function AnalyticsKpiGridSkeleton() {
  return (
    <div className="strip kpis">
      <Tiles count={4} sizes={["h-5 w-40", "h-4 w-full", "h-9 w-28"]} />
    </div>
  );
}

export function AnalyticsChartCardSkeleton() {
  return (
    <SkeletonRegion>
      <div className="skeleton-inset">
        <Blocks sizes={["h-4 w-full", "h-4 w-2/3"]} />
      </div>
      <ChartBody />
    </SkeletonRegion>
  );
}

export function NationalBenchmarkSkeleton() {
  return (
    <div className="skeleton-layout">
      <Blocks sizes={["h-8 w-56"]} />
      <div className="skeleton-benchmark-mobile">
        <Tiles count={5} sizes={["h-7 w-36", "h-5 w-full", "h-4 w-2/3"]} />
      </div>
      <div className="skeleton-benchmark-table skeleton-tile">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index}>
            <Blocks sizes={Array(6).fill("h-5 w-full")} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AnalyticsSkeleton() {
  return (
    <article className="analytics-page">
      <SkeletonRegion>
        <PageHeader />
        <div className="explainers">
          <Tiles count={3} sizes={["h-5 w-40", "h-4 w-full", "h-4 w-3/4"]} />
        </div>
        <Toolbar />
        <AnalyticsKpiGridSkeleton />
      </SkeletonRegion>
      <section className="comparison">
        <Blocks sizes={["h-8 w-64", "h-11 w-48"]} />
        <AnalyticsChartCardSkeleton />
        <Blocks sizes={["h-11 w-32"]} />
      </section>
      <SkeletonRegion>
        <NationalBenchmarkSkeleton />
      </SkeletonRegion>
    </article>
  );
}

export function MethodologySkeleton() {
  return (
    <article>
      <SkeletonRegion>
        <PageHeader />
        <div className="skeleton-methodology">
          <Tiles
            count={4}
            sizes={[
              "h-7 w-56",
              "h-6 w-44",
              "h-4 w-full",
              "h-4 w-full",
              "h-4 w-3/4",
            ]}
          />
        </div>
      </SkeletonRegion>
    </article>
  );
}
