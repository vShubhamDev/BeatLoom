import { BackgroundPaths } from "./background-paths"
import { SignInPage } from "@/components/ui/sign-in-flow-1";

export function DemoBackgroundPaths() {
    return <BackgroundPaths title="Background Paths" />
}

const DemoOne = () => {
  return (
    <div className="flex w-full h-screen justify-center items-center">
      <SignInPage />
    </div>
  );
};

export { DemoOne };
