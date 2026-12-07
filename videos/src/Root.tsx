import React from "react";
import { Composition } from "remotion";
import { LessonVideo } from "./LessonVideo";
import { LessonVideoData } from "./types";
import { ACCROCHES, TRANSITION } from "./Accroches";

// Une composition par leçon dont la timeline existe (src/data/<id>.json)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ctx = (require as any).context("./data", false, /\.json$/);
const all: LessonVideoData[] = ctx.keys().map((k: string) => ctx(k));

export const RemotionRoot: React.FC = () => (
  <>
    {all.map((data) => (
      <Composition
        key={data.id}
        id={data.id}
        component={LessonVideo}
        durationInFrames={data.durationInFrames + (data.accroche ? data.accroche.duree + TRANSITION : 0)}
        fps={data.fps}
        width={1080}
        height={1920}
        defaultProps={{ data }}
      />
    ))}
    {/* 5 accroches de 6 s (mat de Légal) pour le test A/B */}
    {Object.entries(ACCROCHES).map(([id, Comp]) => (
      <Composition key={id} id={id} component={Comp} durationInFrames={180} fps={30} width={1080} height={1920} />
    ))}
  </>
);
