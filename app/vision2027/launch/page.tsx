import VisionBoard from "../board/VisionBoard";

/**
 * Test page for the launch reveal: opens on a "Reveal the 2027 goals" screen, then the
 * host's click runs countdown → light burst + confetti → cards sweep in → music.
 * Press L to reset for another rehearsal.
 */
export default function LaunchPage() {
  return <VisionBoard launch />;
}
