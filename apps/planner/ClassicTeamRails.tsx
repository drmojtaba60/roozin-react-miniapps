import { TeamMembers } from "../../libs/features/team-members";
import { DiscountedProducts } from "../../libs/features/discounted-products";
import { NewProducts } from "../../libs/features/new-products";
export default function ClassicTeamRails() {
  return (
    <>
      <TeamMembers />
      <DiscountedProducts />
      <NewProducts />
    </>
  );
}
