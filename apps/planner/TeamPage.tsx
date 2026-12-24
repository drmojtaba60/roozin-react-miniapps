import { TeamMembers } from "../../libs/features/team-members";
import { DiscountedProducts } from "../../libs/features/discounted-products";
import { NewProducts } from "../../libs/features/new-products";
export default function TeamPage() {
  return (
    <div className="team-page">
      <header>
        <h1>تیم و محصولات</h1>
        <small>اطلاعات نمونه</small>
      </header>
      <TeamMembers />
      <DiscountedProducts />
      <NewProducts />
    </div>
  );
}
