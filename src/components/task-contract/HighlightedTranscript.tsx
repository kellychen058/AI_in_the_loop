export function HighlightedTranscript({ rawNotes, quote }: { rawNotes: string; quote: string }) {
	if (!quote) return <p className="whitespace-pre-wrap font-mono text-[11px] text-[#57534E]">{rawNotes}</p>;
	const parts = rawNotes.split(quote);
	if (parts.length === 1) {
		return (
			<div className="space-y-1.5">
				<p className="text-[11px] font-medium text-[#B45309]">Source excerpt not found verbatim in stored meeting notes.</p>
				<p className="whitespace-pre-wrap font-mono text-[11px] text-[#57534E]">{rawNotes}</p>
			</div>
		);
	}
	return (
		<p className="whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-[#57534E]">
			{parts.map((part, idx) => (
				<span key={idx}>
					{part}
					{idx < parts.length - 1 ? <mark className="rounded bg-[#EEF2FF] px-0.5 font-semibold text-[#4338CA] ring-1 ring-[#C7D2FE]">{quote}</mark> : null}
				</span>
			))}
		</p>
	);
}
