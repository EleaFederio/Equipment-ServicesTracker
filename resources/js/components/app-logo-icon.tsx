import type { ImgHTMLAttributes } from 'react';

export default function AppLogoIcon(
    props: ImgHTMLAttributes<HTMLImageElement>,
) {
    return (
        <img
            {...props}
            src="/imf_cavite.ico"
            alt={props.alt ?? 'IMAF Services Tracker'}
        />
    );
}
