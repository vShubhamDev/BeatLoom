import ElfsightAudioPlayer from "../../components/ElfsightAudioPlayer";

export const metadata = {
  title: "Audio Player | BeatLoom",
  description: "A sleek, dark-themed audio player widget inspired by Elfsight.",
};

export default function PlayerPage() {
  return (
    <main
      className="min-h-screen flex items-center justify-center p-6"
      style={{ background: "#000000" }}
    >
      <ElfsightAudioPlayer />
    </main>
  );
}
