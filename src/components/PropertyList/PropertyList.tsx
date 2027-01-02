import React from "react";
import { Listing } from "../../services/dataService";
import PropertyCard from "../PropertyCard/PropertyCard";
import { getPropertyGridClassName } from "./propertyListHelpers";

interface PropertyListProps {
  properties: Listing[];
  showMap?: boolean;
}

const PropertyList: React.FC<PropertyListProps> = ({
  properties,
  showMap = false,
}) => {
  return (
    <div
      data-testid="property-grid"
      className={getPropertyGridClassName(showMap)}
    >
      {properties.map((property) => (
        <PropertyCard key={property.id} property={property} />
      ))}
    </div>
  );
};

export default PropertyList;
