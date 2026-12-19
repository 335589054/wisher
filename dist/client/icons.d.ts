import * as React from 'react';
export interface IconProps {
    size?: number;
    className?: string;
}
export declare function WisherSparkleIcon({ size, className }: IconProps): React.JSX.Element;
export declare function DocIcon({ size, className }: IconProps): React.JSX.Element;
export declare function CopyIcon({ size, className }: IconProps): React.JSX.Element;
export declare function CheckIcon({ size, className }: IconProps): React.JSX.Element;
export declare function SendIcon({ size, className }: IconProps): React.JSX.Element;
export declare function PlusSessionIcon({ size, className }: IconProps): React.JSX.Element;
export declare function ChevronIcon({ size, direction, className, }: IconProps & {
    direction?: 'down' | 'up' | 'right';
}): React.JSX.Element;
export declare function CodeIcon({ size, className }: IconProps): React.JSX.Element;
export declare function EyeIcon({ size, className }: IconProps): React.JSX.Element;
export declare function LockIcon({ size, className }: IconProps): React.JSX.Element;
export declare function EditIcon({ size, className }: IconProps): React.JSX.Element;
export declare function ExternalLinkIcon({ size, className }: IconProps): React.JSX.Element;
