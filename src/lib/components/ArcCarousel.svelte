<script lang="ts">
  import { goto } from "$app/navigation";
  import { untrack, type Snippet } from "svelte";
  import { Spring, Tween } from "svelte/motion";
  import { cubicInOut } from "svelte/easing";
  import { ARC, type ArcOptions } from "$lib/arc";
  import { PALETTE } from "$lib/config";
  import { detail } from "$lib/nav.svelte";
  import { projectHref, type Project } from "$lib/wp";
  import { plain, rich } from "$lib/text";

  let {
    projects,
    current = null,
    open: isOpen = !!current,
    options = ARC,
    links = true,
    onnavigate,
    onclose,
    children,
  }: {
    projects: Project[];
    current?: string | null;
    open?: boolean;
    options?: ArcOptions;
    links?: boolean;
    onnavigate?: (project: Project) => void;
    onclose?: () => void;
    children?: Snippet;
  } = $props();

  const o = $derived(options);

  let viewport = $state(0);
  let boxWidth = $state(0);
  let boxHeight = $state(0);
  const stacked = $derived(viewport > 0 && viewport <= 640);
  const half = $derived(stacked ? boxHeight : boxWidth);
  const height = $derived(stacked ? boxWidth : boxHeight);
  const sizeFor = (opts: ArcOptions) =>
    opts.size *
    (stacked
      ? Math.min(0.72 * height, 0.62 * half * (4 / 3))
      : Math.min(0.82 * half, 0.66 * height));
  const itemWidth = $derived(sizeFor(o));

  const position = new Spring(0, { stiffness: 0.1, damping: 0.9 });

  function makeRoad() {
    const vary = (spread: number) =>
      o.vary ? 1 + (Math.random() * 2 - 1) * spread : 1;
    const sign = o.vary && Math.random() < 0.5 ? -1 : 1;
    const amp = vary(0.33) * sign;
    return {
      amplitude: o.wave * amp,
      lift: o.lift * amp,
      waves: o.waves * vary(0.28),
    };
  }

  const road = new Spring(makeRoad(), { stiffness: 0.04, damping: 0.8 });

  const roadKey = $derived(
    [projects.map((p) => p.id).join(), o.wave, o.lift, o.waves, o.vary].join(
      "|",
    ),
  );
  let lastRoad: string | null = null;
  $effect(() => {
    if (lastRoad !== null && lastRoad !== roadKey) road.target = makeRoad();
    lastRoad = roadKey;
  });

  function bend(f: number, opts: ArcOptions) {
    if (f <= 0) return { x: 0, y: 0 };
    const { amplitude, lift, waves } = road.current;
    const envelope = 1 - opts.damp * f * f;
    const phase = (opts.phase * Math.PI) / 180;
    const twist = phase + (opts.twist * Math.PI) / 180;
    const angle = Math.PI * 2 * waves * f;
    return {
      x: amplitude * envelope * (Math.sin(angle + phase) - Math.sin(phase)),
      y: lift * envelope * (Math.sin(angle + twist) - Math.sin(twist)),
    };
  }

  const noise = (index: number, seed: number) => {
    const v = Math.sin(index * 127.1 + seed * 311.7) * 43758.5453;
    return (v - Math.floor(v)) * 2 - 1;
  };

  const count = $derived(projects.length);
  const mod = (n: number) => ((n % count) + count) % count;
  const active = $derived(mod(Math.round(position.target)));

  function offset(index: number, from: number) {
    const t = mod(index - from);
    return t > count - 1 ? t - count : t;
  }

  function shortest(index: number, from: number) {
    const t = mod(index - from);
    return t >= count / 2 ? t - count : t;
  }

  function go(target: number) {
    position.target = target;
  }

  function nearest(index: number) {
    const from = Math.round(position.target);
    return from + shortest(index, from);
  }

  function settleOn(target: number) {
    go(target);
    follow();
  }

  function follow() {
    const project = projects[active];
    if (!isOpen || !project || project.slug === current) return;
    if (project.detail) onnavigate?.(project);
    else onclose?.();
  }

  let synced: string | null = null;
  $effect(() => {
    const slug = current;
    untrack(() => {
      if (slug === synced) return;
      synced = slug;
      const index = projects.findIndex((p) => p.slug === slug);
      if (index >= 0 && index !== active) go(nearest(index));
    });
  });

  const boxRatio = 4 / 3;

  type Side = "left" | "right";
  type Pose = {
    x: number;
    y: number;
    t: number;
    scale: number;
    tilt: number;
    turn: number;
    blur: number;
    width: number;
    ratio: number | null;
  };
  type Placer = (index: number, side: Side) => Pose | null;

  function point(f: number, opts: ArcOptions) {
    const wave = bend(f, opts);
    if (opts.curve === "line")
      return {
        x: half * (opts.startX + (opts.endX - opts.startX) * f + wave.x),
        y: height * (opts.startY + (opts.endY - opts.startY) * f + wave.y),
      };
    const angle =
      ((opts.frontAngle - opts.sweep * f) * Math.PI) / 180 + 2 * wave.y;
    const portrait = height > 2.4 * half;
    const grow = (1 + wave.x) * (1 - opts.spiral * f);
    const rx = Math.min(opts.radius * height, 0.68 * half);
    const ry = portrait ? 0.3 * height : rx;
    return {
      x: half + rx * grow * Math.cos(angle),
      y: opts.centerY * height - ry * grow * Math.sin(angle),
    };
  }

  const placer =
    (opts: ArcOptions, slot = (index: number) => index): Placer =>
    (index, side) => {
      const shrink = 1 - opts.farScale;
      const size = sizeFor(opts);
      const step =
        count > 1
          ? Math.max(
              opts.step,
              Math.log(1 / opts.farScale) / (shrink * (count - 1)),
            )
          : opts.step;
      const recede = (t: number) =>
        t >= 0 ? Math.min(1, (1 - Math.exp(-shrink * step * t)) / shrink) : 0;

      const at = slot(index);
      const t = offset(at, position.current);
      const f = recede(t);
      const scale = (1 - shrink * f) * Math.max(0, Math.min(1, count - 1 - t));
      if (scale < 0.02 || recede(t - 1) >= 1) return null;

      const loose = Math.max(0, Math.min(1, t));
      const spread = opts.scatter * half * scale * loose;
      const on = point(f, opts);
      const px = on.x + noise(at, 1) * spread;
      const py = on.y + noise(at, 2) * spread;
      const turn =
        opts.frontTurn + (opts.endTurn - opts.frontTurn) * f ** opts.turnEase;
      const tilt = noise(at, 3) * opts.tilt * loose;

      const { width: w = 0, height: h = 0 } =
        (side === "left" && projects[index].cover) || {};
      const ratio = w && h ? w / h : null;
      const width =
        ratio && ratio < boxRatio ? (size / boxRatio) * ratio : size;
      const tall = ratio ? width / ratio : size / boxRatio;
      // across = towards the seam, along = parallel to it
      const across = stacked ? tall : width;
      const along = stacked ? width : tall;
      const reach = (across * scale * Math.cos((turn * Math.PI) / 180)) / 2;
      const x =
        opts.hinge || stacked
          ? Math.max(reach + 8, Math.min(px, half - reach))
          : px;
      const rise = (along * scale) / 2 + 8;
      const fit = stacked
        ? Math.min(Math.max(py, rise), Math.max(rise, height - rise))
        : py;
      const flip = side === "right" ? -1 : 1;
      return {
        x: side === "right" ? half - x : x,
        y: t < 0 ? fit - t * (1.5 * height - fit) : fit,
        t,
        scale,
        tilt: flip * tilt,
        turn: flip * turn,
        blur: (opts.blur * f) / scale,
        width,
        ratio,
      };
    };

  function mix(a: Pose | null, b: Pose | null, k: number): Pose | null {
    if (!a || !b) {
      const only = a ?? b;
      if (!only) return null;
      a ??= { ...only, scale: 0 };
      b ??= { ...only, scale: 0 };
    }
    const lerp = (key: keyof Omit<Pose, "ratio">) =>
      a[key] + (b[key] - a[key]) * k;
    return {
      x: lerp("x"),
      y: lerp("y"),
      t: lerp("t"),
      scale: lerp("scale"),
      tilt: lerp("tilt"),
      turn: lerp("turn"),
      blur: lerp("blur"),
      width: lerp("width"),
      ratio: b.ratio,
    };
  }

  const morph = new Tween(1, { duration: 900, easing: cubicInOut });
  const target = $derived(placer(o));
  let from = $state.raw<Placer>(placer(untrack(() => options)));
  let lastOptions: ArcOptions | null = null;
  let lastOrder: string[] = untrack(() => projects.map((p) => p.slug));
  $effect(() => {
    const next = options;
    const order = projects.map((p) => p.slug);
    untrack(() => {
      const was = new Map(lastOrder.map((slug, i) => [slug, i]));
      const reordered =
        order.length === lastOrder.length &&
        order.some((slug, i) => slug !== lastOrder[i]) &&
        order.every((slug) => was.has(slug));
      if (lastOptions && (lastOptions !== next || reordered)) {
        const before = from;
        const k = morph.current;
        if (reordered) {
          const slot = (i: number) => was.get(order[i])!;
          from = placer(lastOptions, slot);
          const index = order.indexOf(current ?? "");
          if (index >= 0) {
            const shift = shortest(index, slot(index));
            position.set(position.current + shift, { instant: true });
            from = placer(lastOptions, (i) => slot(i) + shift);
          }
        } else {
          const after = placer(lastOptions);
          from = k >= 1 ? after : (i, s) => mix(before(i, s), after(i, s), k);
        }
        morph.set(0, { duration: 0 });
        morph.target = 1;
      }
      lastOptions = next;
      lastOrder = order;
    });
  });

  function place(index: number, side: Side) {
    const k = morph.current;
    const p =
      k >= 1
        ? target(index, side)
        : mix(from(index, side), target(index, side), k);
    if (!p || p.scale < 0.01) return "visibility: hidden";
    const move = stacked
      ? `translate(${p.y}px, ${p.x}px)`
      : `translate(${p.x}px, ${p.y}px)`;
    const hingeTurn = stacked
      ? `rotateX(${-p.turn}deg)`
      : `rotateY(${p.turn}deg)`;
    return [
      `z-index: ${1000 - Math.round(p.t * 50)}`,
      `filter: blur(${Math.min(40, Math.round(p.blur * 2) / 2)}px)`,
      `transform: ${move} translate(-50%, -50%) scale(${p.scale}) rotateZ(${p.tilt}deg) ${hingeTurn}`,
      `pointer-events: ${p.t < -0.5 ? "none" : "auto"}`,
      `width: ${p.width}px`,
      ...(p.ratio
        ? [`aspect-ratio: ${p.ratio}`]
        : side === "right"
          ? [`max-height: ${(p.width * 3) / 4}px`]
          : []),
    ].join(";");
  }

  let windowResizing = $state(false);
  let resizeEnd: ReturnType<typeof setTimeout>;
  function onresize() {
    windowResizing = true;
    clearTimeout(resizeEnd);
    resizeEnd = setTimeout(() => (windowResizing = false), 200);
  }

  let settle: ReturnType<typeof setTimeout>;
  function onwheel(event: WheelEvent) {
    event.preventDefault();
    const delta =
      Math.abs(event.deltaY) > Math.abs(event.deltaX)
        ? event.deltaY
        : event.deltaX;
    const lines = event.deltaMode === 1 ? 40 : event.deltaMode === 2 ? 800 : 1;
    go(position.target + (delta * lines) / 400);
    clearTimeout(settle);
    settle = setTimeout(follow, 300);
  }

  let drag: {
    x: number;
    y: number;
    from: number;
    moved: boolean;
    axis: "x" | "y" | null;
  } | null = null;
  function onpointerdown(event: PointerEvent) {
    drag = {
      x: event.clientX,
      y: event.clientY,
      from: position.target,
      moved: false,
      axis: stacked ? null : "y",
    };
  }
  function onpointermove(event: PointerEvent) {
    if (!drag) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.axis) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) <= 4) return;
      drag.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
    }
    const d = drag.axis === "x" ? dx : dy;
    if (!drag.moved && Math.abs(d) <= 4) return;
    drag.moved = true;
    go(drag.from + d / 120);
  }
  function onpointerup() {
    if (drag?.moved) settleOn(Math.round(position.target));
    setTimeout(() => (drag = null));
  }

  function onkeydown(event: KeyboardEvent) {
    if (["ArrowDown", "ArrowRight"].includes(event.key))
      settleOn(Math.round(position.target) + 1);
    else if (["ArrowUp", "ArrowLeft"].includes(event.key))
      settleOn(Math.round(position.target) - 1);
    else return;
    event.preventDefault();
  }

  function select(event: MouseEvent, index: number) {
    if (!drag?.moved && index === active && current === projects[index].slug) {
      event.preventDefault();
      onclose?.();
      return;
    }
    if (drag?.moved || index !== active || !projects[index].detail || !links) {
      event.preventDefault();
      if (!drag?.moved && index !== active) settleOn(nearest(index));
    }
  }

  function open(event: MouseEvent, index: number) {
    select(event, index);
    if (!event.defaultPrevented) goto(projectHref(projects[index]));
  }

  const description = (project: Project) =>
    rich(project.excerpt, plain(project.title));
</script>

<svelte:window
  bind:innerWidth={viewport}
  {onkeydown}
  {onpointermove}
  {onpointerup}
  {onresize}
/>

<div
  class="curtains flex h-dvh w-full justify-center overflow-hidden bg-grey"
  class:open={isOpen}
  class:resizing={detail.resizing || windowResizing}
  style="--item-width: {itemWidth}px;{detail.width
    ? `--open-width: ${detail.width}px`
    : ''}"
  aria-roledescription="carousel"
  aria-label="Projects"
  role="region"
>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    class="half left"
    bind:clientWidth={boxWidth}
    bind:clientHeight={boxHeight}
    {onwheel}
    {onpointerdown}
  >
    {#if half && count}
      {#each projects as project, i (project.id)}
        <a
          href={project.detail && links ? projectHref(project) : undefined}
          class="item"
          class:closed={!project.detail && i === active}
          style={place(i, "left")}
          aria-label={plain(project.title)}
          aria-current={i === active ? "true" : undefined}
          tabindex={i === active ? 0 : -1}
          draggable="false"
          onclick={(e) => select(e, i)}
        >
          {#if project.cover}
            <img
              class="h-full w-full object-cover"
              src={project.cover.thumb}
              alt={project.cover.alt}
              draggable="false"
              decoding="async"
            />
          {:else}
            <span class="grid h-full place-items-center">
              {@html project.title}
            </span>
          {/if}
        </a>
      {/each}
    {/if}
  </div>

  <section class="stage-center" aria-label="Project" inert={!isOpen}>
    {@render children?.()}
  </section>

  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="half right" {onwheel} {onpointerdown}>
    {#if half && count}
      {#each projects as project, i (project.id)}
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <div
          class="item card sheet flex flex-col overflow-hidden p-(--pad)"
          class:closed={!project.detail && i === active}
          style="{place(i, 'right')};background:{PALETTE[i % PALETTE.length]
            .bg};color:{PALETTE[i % PALETTE.length].fg}"
          aria-hidden={i === active ? undefined : "true"}
          role="presentation"
          onclick={(e) => open(e, i)}
        >
          <div class="flex min-h-0 flex-col gap-(--pad)">
            <h2
              class="title line-clamp-3 shrink-0"
              class:outline={PALETTE[i % PALETTE.length].outline}
            >
              {@html project.title}
            </h2>
            {#if project.categories.length}
              <ul class="flex flex-wrap gap-(--pad) max-sm:hidden">
                {#each project.categories as category (category)}
                  <li class="pill">{category}</li>
                {/each}
              </ul>
            {/if}
            <p class="line-clamp-6 text-pretty max-sm:line-clamp-3">
              {@html description(project)}
            </p>
            {#if project.links.length || project.detail}
              <div class="flex items-end justify-between gap-(--pad) pt-2">
                <ul class="links max-sm:hidden">
                  {#if project.links.length}
                    <a
                      href={project.links[0].href}
                      target="_blank"
                      rel="external noopener"
                      class="link"
                      tabindex={i === active ? 0 : -1}
                      onclick={(e) => e.stopPropagation()}
                    >
                      ↗ {project.links[0].label}
                    </a>
                  {/if}
                  <!-- {#each project.links as link (link.href)}
                    <li>
                      <a
                        href={link.href}
                        target="_blank"
                        rel="external noopener"
                        class="link"
                        tabindex={i === active ? 0 : -1}
                        onclick={(e) => e.stopPropagation()}>↗ {link.label}</a
                      >
                    </li>
                  {/each} -->
                </ul>
                {#if project.detail}
                  <span class="ml-auto shrink-0 font-sans" aria-hidden="true">
                    More info
                  </span>
                {/if}
              </div>
            {/if}
          </div>
        </div>
      {/each}
    {/if}
  </div>

  <p class="sr-only" aria-live="polite">
    {plain(projects[active]?.title ?? "")}
  </p>
</div>

<style>
  .curtains {
    --open-width: min(52vw, 960px);
    --ease: 900ms cubic-bezier(0.65, 0, 0.35, 1);
  }

  .half {
    position: relative;
    flex: none;
    width: 50vw;
    height: 100%;
    touch-action: none;
    user-select: none;
    perspective: 1600px;
    transition: translate var(--ease);
  }

  .half.left {
    perspective-origin: 100% 50%;
    translate: calc(var(--open-width) / 2) 0;
    background: white;
  }

  .half.right {
    perspective-origin: 0% 50%;
    translate: calc(var(--open-width) / -2) 0;
    background: var(--color-mist);
  }

  .stage-center {
    position: relative;
    z-index: 1400;
    flex: none;
    display: flex;
    justify-content: center;
    width: var(--open-width);
    height: 100%;
    overflow: hidden;
    background: var(--color-mist);
    clip-path: inset(0 50%);
    transition: clip-path var(--ease);
  }

  .open .stage-center {
    clip-path: inset(0 0);
  }

  .open .half {
    translate: none;
  }

  .resizing .stage-center,
  .resizing .half {
    transition: none;
  }

  .item {
    position: absolute;
    top: 0;
    left: 0;
    width: var(--item-width);
    aspect-ratio: 4 / 3;
    background: white;
    outline: 1px solid black;
    will-change: transform;
    cursor: pointer;
  }

  /* .item:has(img) {
    outline: none;
  } */

  .item.closed {
    cursor: default;
  }

  .card {
    height: auto;
    max-height: calc(var(--item-width) * 3 / 4);
    aspect-ratio: auto;
  }

  .outline {
    color: transparent;
    -webkit-text-stroke: 1px white;
  }

  @media (max-width: 640px) {
    .curtains {
      --open-width: 100vw !important;
      --open-height: 100dvh;
      flex-direction: column;
    }

    .half {
      width: 100vw;
      height: 50dvh;
      perspective: 1000px;
    }

    .half.left {
      perspective-origin: 50% 100%;
      translate: 0 calc(var(--open-height) / 2);
    }

    .half.right {
      perspective-origin: 50% 0%;
      translate: 0 calc(var(--open-height) / -2);
    }

    .stage-center {
      position: relative;
      z-index: 1800;
      width: 100vw;
      height: var(--open-height);
      clip-path: inset(50% 0);
    }

    .open .half {
      translate: none;
    }
  }
</style>
