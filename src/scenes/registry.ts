import type React from "react";
import type { SceneProps } from "../lib/types";
import { SodaHook, SodaGas, SodaNeed, SodaScratch, SodaRelease, SodaClose } from "./SodaScenes";

/** Names used in the plan's `component` field. */
export const SCENE_REGISTRY: Record<string, React.FC<SceneProps>> = {
  SodaHook, SodaGas, SodaNeed, SodaScratch, SodaRelease, SodaClose,
};
