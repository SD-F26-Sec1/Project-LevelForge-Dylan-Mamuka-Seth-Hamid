package edu.temple.levelforge.repo;

import edu.temple.levelforge.model.Asset;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AssetRepository extends JpaRepository<Asset, String> {

    /** How many images a user has uploaded, for the per-user limit. */
    long countByOwner(String owner);
}
