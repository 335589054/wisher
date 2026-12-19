import * as React from 'react';
import { type MarkdownDocCardEventData, type WisherWelcomeEventData } from '../../shared/types.js';
export declare function MarkdownDocCard(props: {
    node?: {
        data?: MarkdownDocCardEventData;
    };
}): React.JSX.Element | null;
export declare function WisherWelcomeCard(props: {
    node?: {
        data?: WisherWelcomeEventData;
    };
    useSession?: any;
}): React.JSX.Element | null;
