import { FallingStarsBg } from "@/components/ui/fancy-bg-falling-stars";

export default function BgFallingStarsDemo() {
	return (
		<div className="bg-background relative h-[400px] w-[44rem] max-w-full overflow-hidden rounded-lg border">
			<FallingStarsBg />
			<div className="relative z-10 flex h-full items-center justify-center">
				<h2 className="text-foreground text-4xl font-bold">Falling Stars</h2>
			</div>
		</div>
	);
}
