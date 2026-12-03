import type { CSSProperties } from "react";
import arrowRightSvg from "@/app/icons/arrow-right.svg";
import checkSvg from "@/app/icons/check.svg";
import clockSvg from "@/app/icons/clock.svg";
import closeSvg from "@/app/icons/close.svg";
import editSvg from "@/app/icons/edit.svg";
import externalLinkSvg from "@/app/icons/external-link.svg";
import eyeOffSvg from "@/app/icons/eye-off.svg";
import eyeSvg from "@/app/icons/eye.svg";
import gridSvg from "@/app/icons/grid.svg";
import inboxSvg from "@/app/icons/inbox.svg";
import listSvg from "@/app/icons/list.svg";
import mapPinSvg from "@/app/icons/map-pin.svg";
import plusSvg from "@/app/icons/plus.svg";
import searchSvg from "@/app/icons/search.svg";
import trashSvg from "@/app/icons/trash.svg";
import userSvg from "@/app/icons/user.svg";

type IconProps = {
  width?: number;
  height?: number;
  className?: string;
};

type StaticSvg = {
  src: string;
};

function createSvgIcon(asset: StaticSvg) {
  return function SvgIcon({ width = 16, height = 16, className }: IconProps) {
    const maskUrl = `url("${asset.src}")`;
    const style: CSSProperties = {
      display: "inline-block",
      width,
      height,
      flexShrink: 0,
      backgroundColor: "currentColor",
      maskImage: maskUrl,
      WebkitMaskImage: maskUrl,
      maskRepeat: "no-repeat",
      WebkitMaskRepeat: "no-repeat",
      maskPosition: "center",
      WebkitMaskPosition: "center",
      maskSize: "contain",
      WebkitMaskSize: "contain",
    };

    return (
      <span
        aria-hidden="true"
        className={className ? `svg-icon ${className}` : "svg-icon"}
        style={style}
      />
    );
  };
}

export const SearchIcon = createSvgIcon(searchSvg);
export const ClockIcon = createSvgIcon(clockSvg);
export const MapPinIcon = createSvgIcon(mapPinSvg);
export const UserIcon = createSvgIcon(userSvg);
export const ExternalLinkIcon = createSvgIcon(externalLinkSvg);
export const PlusIcon = createSvgIcon(plusSvg);
export const CloseIcon = createSvgIcon(closeSvg);
export const CheckIcon = createSvgIcon(checkSvg);
export const EditIcon = createSvgIcon(editSvg);
export const TrashIcon = createSvgIcon(trashSvg);
export const ListIcon = createSvgIcon(listSvg);
export const GridIcon = createSvgIcon(gridSvg);
export const ArrowRightIcon = createSvgIcon(arrowRightSvg);
export const EyeIcon = createSvgIcon(eyeSvg);
export const EyeOffIcon = createSvgIcon(eyeOffSvg);
export const InboxIcon = createSvgIcon(inboxSvg);
